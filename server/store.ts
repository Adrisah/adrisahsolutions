import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type { DatabaseState, PublicUser, StoredUser, AppNotification, CommissionType, CommissionTransaction } from '../src/shared/types.ts';
import { createInitialSeedState } from './seed.ts';

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_FILE = path.join(DATA_DIR, 'adrisah-store.json');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');

function ensureDirs(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

let stateCache: DatabaseState | null = null;
let writeQueue: Promise<void> = Promise.resolve();

export function loadStore(): DatabaseState {
  if (stateCache) {
    return stateCache;
  }
  ensureDirs();
  if (fs.existsSync(STORE_FILE)) {
    try {
      const raw = fs.readFileSync(STORE_FILE, 'utf8');
      const parsed = JSON.parse(raw) as DatabaseState;
      if (parsed && Array.isArray(parsed.serviceCategories) && Array.isArray(parsed.users)) {
        if (parsed.siteSettings?.contactEmail === 'info@adrisahsolutions.zm') {
          parsed.siteSettings.contactEmail = 'adrisahsolutions@gmail.com';
        }
        if (parsed.siteSettings?.contactPhones?.[0]?.includes('XXX')) {
          parsed.siteSettings.contactPhones = ['0952683929', '0950105569'];
        }
        if (parsed.siteSettings?.whatsappNumber === '+260000000000') {
          parsed.siteSettings.whatsappNumber = '+260952683929';
        }
        let migrated = false;
        if (parsed.serviceCategories.some((c) => c.id === 'cat-hr' || c.slug === 'recruitment-hr')) {
          parsed.serviceCategories = parsed.serviceCategories
            .filter((c) => c.id !== 'cat-hr' && c.slug !== 'recruitment-hr')
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map((c, idx) => ({
              ...c,
              code: String.fromCharCode(65 + idx),
              sortOrder: idx + 1,
            }));
          migrated = true;
        }
        if (Array.isArray(parsed.services)) {
          const filteredServices = parsed.services.filter(
            (s) => s.categoryId !== 'cat-hr' && !s.id.startsWith('srv-hr-')
          );
          if (filteredServices.length !== parsed.services.length) {
            parsed.services = filteredServices;
            migrated = true;
          }
        }
        if (Array.isArray(parsed.providerProfiles)) {
          for (const profile of parsed.providerProfiles) {
            if (Array.isArray(profile.serviceCategoryIds) && profile.serviceCategoryIds.includes('cat-hr')) {
              profile.serviceCategoryIds = profile.serviceCategoryIds.filter((id) => id !== 'cat-hr');
              migrated = true;
            }
          }
        }
        if (Array.isArray(parsed.commissionSettings)) {
          const filteredSettings = parsed.commissionSettings.filter((r) => r.categoryId !== 'cat-hr');
          if (filteredSettings.length !== parsed.commissionSettings.length) {
            parsed.commissionSettings = filteredSettings;
            migrated = true;
          }
        }
        if (migrated) {
          persistSync(parsed);
        }
        stateCache = parsed;
        return stateCache;
      }
    } catch (error) {
      console.error('Failed to read existing store, re-initializing:', error);
    }
  }
  stateCache = createInitialSeedState();
  persistSync(stateCache);
  return stateCache;
}

function persistSync(state: DatabaseState): void {
  ensureDirs();
  const tmpFile = `${STORE_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmpFile, STORE_FILE);
}

export function mutateStore<T>(mutator: (state: DatabaseState) => T): Promise<T> {
  const task = writeQueue.then(() => {
    const state = loadStore();
    const result = mutator(state);
    persistSync(state);
    return result;
  });
  writeQueue = task.then(
    () => undefined,
    () => undefined
  );
  return task;
}

export function nextReferenceNumber(state: DatabaseState): string {
  state.sequenceCounter += 1;
  return `ADR-${String(state.sequenceCounter).padStart(6, '0')}`;
}

export function generateId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 12)}`;
}

export function sanitizeUser(user: StoredUser): PublicUser {
  const { passwordHash: _hash, passwordSalt: _salt, ...pub } = user;
  return pub;
}

export function hashPassword(password: string): { passwordHash: string; passwordSalt: string } {
  const passwordSalt = crypto.randomBytes(16).toString('hex');
  const passwordHash = crypto.scryptSync(password, passwordSalt, 64).toString('hex');
  return { passwordHash, passwordSalt };
}

export function verifyPassword(password: string, passwordHash: string, passwordSalt: string): boolean {
  const derived = crypto.scryptSync(password, passwordSalt, 64);
  const stored = Buffer.from(passwordHash, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

export function pushNotification(
  state: DatabaseState,
  notification: Omit<AppNotification, 'id' | 'createdAt' | 'read'>
): void {
  state.notifications.unshift({
    id: generateId('ntf'),
    createdAt: new Date().toISOString(),
    read: false,
    ...notification,
  });
  if (state.notifications.length > 500) {
    state.notifications = state.notifications.slice(0, 500);
  }
}

export function notifyAllAdmins(
  state: DatabaseState,
  title: string,
  message: string,
  type: string,
  relatedId?: string
): void {
  const admins = state.users.filter((u) => u.role === 'admin' && u.status === 'active');
  if (admins.length === 0) {
    // Store with sentinel so the first admin who signs in receives pending notifications
    pushNotification(state, {
      recipientUserId: 'admin-broadcast',
      recipientRole: 'admin',
      title,
      message,
      type,
      relatedId,
    });
    return;
  }
  for (const admin of admins) {
    pushNotification(state, {
      recipientUserId: admin.id,
      recipientRole: 'admin',
      title,
      message,
      type,
      relatedId,
    });
  }
}

export function logAdminActivity(
  state: DatabaseState,
  admin: PublicUser,
  action: string,
  entityType: string,
  entityId: string,
  details: string
): void {
  state.adminActivityLogs.unshift({
    id: generateId('log'),
    adminUserId: admin.id,
    adminEmail: admin.email,
    action,
    entityType,
    entityId,
    details,
    createdAt: new Date().toISOString(),
  });
  if (state.adminActivityLogs.length > 500) {
    state.adminActivityLogs = state.adminActivityLogs.slice(0, 500);
  }
}

export function resolveCommissionRule(
  state: DatabaseState,
  providerUserId: string,
  categoryId: string
): { type: CommissionType; value: number } {
  // Priority 1: explicit provider commission setting override
  const providerSetting = state.commissionSettings.find(
    (s) => s.scope === 'provider' && s.providerUserId === providerUserId
  );
  if (providerSetting) {
    return { type: providerSetting.type, value: providerSetting.value };
  }
  // Priority 2: provider profile agreed default
  const profile = state.providerProfiles.find((p) => p.userId === providerUserId);
  if (profile && profile.defaultCommissionValue > 0) {
    return { type: profile.defaultCommissionType, value: profile.defaultCommissionValue };
  }
  // Priority 3: category override
  const categorySetting = state.commissionSettings.find(
    (s) => s.scope === 'category' && s.categoryId === categoryId
  );
  if (categorySetting) {
    return { type: categorySetting.type, value: categorySetting.value };
  }
  // Priority 4: global setting
  const globalSetting = state.commissionSettings.find((s) => s.scope === 'global');
  if (globalSetting) {
    return { type: globalSetting.type, value: globalSetting.value };
  }
  return { type: 'percentage', value: 10 };
}

export function calculateCommission(
  serviceValueZmw: number,
  type: CommissionType,
  rateOrFixed: number
): { commissionDueZmw: number; providerShareZmw: number } {
  const safeVal = Math.max(0, Number(serviceValueZmw) || 0);
  const safeRate = Math.max(0, Number(rateOrFixed) || 0);
  const rawCommission = type === 'percentage' ? (safeVal * safeRate) / 100 : safeRate;
  const commissionDueZmw = Math.round(Math.min(rawCommission, safeVal) * 100) / 100;
  const providerShareZmw = Math.round((safeVal - commissionDueZmw) * 100) / 100;
  return { commissionDueZmw, providerShareZmw };
}

export function recalculateCommissionPaymentStatus(
  state: DatabaseState,
  tx: CommissionTransaction
): void {
  const verifiedTotal = state.paymentRecords
    .filter((p) => p.commissionTransactionId === tx.id && p.verifiedStatus === 'VERIFIED')
    .reduce((sum, p) => sum + p.amountZmw, 0);
  tx.amountPaidZmw = Math.round(verifiedTotal * 100) / 100;
  if (tx.status !== 'WAIVED') {
    if (tx.amountPaidZmw >= tx.commissionDueZmw && tx.commissionDueZmw > 0) {
      tx.status = 'PAID';
    } else if (tx.amountPaidZmw > 0) {
      tx.status = 'PARTIAL';
    } else {
      tx.status = 'PENDING';
    }
  }
  tx.updatedAt = new Date().toISOString();
}
