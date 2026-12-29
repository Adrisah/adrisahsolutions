import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import type {
  AdminOverviewStats,
  CommissionStatus,
  DatabaseState,
  EnrichedServiceRequest,
  ProviderApprovalStatus,
  RequestStatus,
  UploadedDocument,
} from './src/shared/types.ts';
import {
  UPLOADS_DIR,
  calculateCommission,
  generateId,
  hashPassword,
  loadStore,
  logAdminActivity,
  mutateStore,
  nextReferenceNumber,
  notifyAllAdmins,
  pushNotification,
  recalculateCommissionPaymentStatus,
  resolveCommissionRule,
  sanitizeUser,
  verifyPassword,
} from './server/store.ts';
import {
  type AuthedRequest,
  createSessionToken,
  requireAuth,
  requireRole,
} from './server/auth.ts';
import { askAdrisahAssistant } from './server/gemini.ts';

const PORT = Number(process.env.PORT || 3000);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_UPLOAD_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

function MIME_TO_EXT(mime: string): string {
  switch (mime) {
    case 'image/jpeg':
      return '.jpg';
    case 'image/png':
      return '.png';
    case 'image/webp':
      return '.webp';
    case 'application/pdf':
      return '.pdf';
    default:
      return '.bin';
  }
}

function saveBase64Upload(
  originalName: string,
  mimeType: string,
  base64Data: string
): UploadedDocument {
  if (!ALLOWED_UPLOAD_MIMES.has(mimeType)) {
    throw new Error('Only JPG, PNG, WebP images and PDF documents are accepted.');
  }
  const cleanBase64 = base64Data.includes(',') ? base64Data.split(',')[1] || '' : base64Data;
  const buf = Buffer.from(cleanBase64, 'base64');
  if (buf.length === 0 || buf.length > MAX_UPLOAD_BYTES) {
    throw new Error('Uploaded file must be under 5 MB.');
  }
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  const id = `${crypto.randomUUID()}${MIME_TO_EXT(mimeType)}`;
  const target = path.resolve(UPLOADS_DIR, id);
  if (!target.startsWith(UPLOADS_DIR + path.sep)) {
    throw new Error('Invalid file path.');
  }
  fs.writeFileSync(target, buf);
  return {
    id,
    originalName: originalName.replace(/[^a-zA-Z0-9._ -]/g, '_').slice(0, 120) || id,
    mimeType,
    sizeBytes: buf.length,
    uploadedAt: new Date().toISOString(),
  };
}

function enrichRequest(
  state: DatabaseState,
  reqItem: DatabaseState['serviceRequests'][number],
  viewerRole: 'customer' | 'provider' | 'admin'
): EnrichedServiceRequest {
  const service = state.services.find((s) => s.id === reqItem.serviceId);
  const category = state.serviceCategories.find((c) => c.id === reqItem.categoryId);
  const quotation = state.quotations
    .filter((q) => q.requestId === reqItem.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  const assignmentRaw = state.providerAssignments
    .filter((a) => a.requestId === reqItem.id)
    .sort((a, b) => b.assignedAt.localeCompare(a.assignedAt))[0];
  const jobRecord = state.jobRecords.find((j) => j.requestId === reqItem.id);
  const commission = state.commissionTransactions.find((c) => c.requestId === reqItem.id);

  let assignment: EnrichedServiceRequest['assignment'] = undefined;
  if (assignmentRaw) {
    const providerProfile = state.providerProfiles.find(
      (p) => p.userId === assignmentRaw.providerUserId
    );
    const providerUser = state.users.find((u) => u.id === assignmentRaw.providerUserId);
    const canSeeProviderContact =
      viewerRole === 'admin' ||
      viewerRole === 'provider' ||
      (viewerRole === 'customer' && reqItem.releaseProviderToCustomer);

    if (canSeeProviderContact) {
      assignment = {
        ...assignmentRaw,
        providerBusinessName: providerProfile?.businessName,
        providerContactPerson: providerProfile?.contactPerson,
        providerPhone: viewerRole === 'customer' && !reqItem.releaseProviderToCustomer ? undefined : providerUser?.phone,
        providerEmail: viewerRole === 'admin' ? providerUser?.email : undefined,
        providerLocation: providerProfile?.location,
      };
    }
  }

  return {
    ...reqItem,
    internalNotes: viewerRole === 'admin' ? reqItem.internalNotes : '',
    serviceTitle: service?.title || 'Service Request',
    categoryName: category?.name || 'General Services',
    quotation: viewerRole === 'provider' ? undefined : quotation,
    assignment,
    jobRecord,
    commission: viewerRole === 'customer' ? undefined : commission,
  };
}

function buildAdminStats(state: DatabaseState): AdminOverviewStats {
  const totalCustomers = state.users.filter((u) => u.role === 'customer').length;
  const totalProviders = state.providerProfiles.length;
  const pendingProviders = state.providerProfiles.filter((p) => p.approvalStatus === 'pending').length;
  const approvedProviders = state.providerProfiles.filter((p) => p.approvalStatus === 'approved').length;
  const totalRequests = state.serviceRequests.length;
  const newRequests = state.serviceRequests.filter((r) => r.status === 'NEW REQUEST').length;
  const underReviewRequests = state.serviceRequests.filter((r) => r.status === 'UNDER REVIEW').length;
  const assignedJobs = state.serviceRequests.filter(
    (r) => r.status === 'PROVIDER ASSIGNED' || r.status === 'QUOTATION SENT'
  ).length;
  const inProgressJobs = state.serviceRequests.filter((r) => r.status === 'IN PROGRESS').length;
  const completedJobs = state.serviceRequests.filter((r) => r.status === 'COMPLETED').length;
  const cancelledJobs = state.serviceRequests.filter((r) => r.status === 'CANCELLED').length;

  const activeCommissions = state.commissionTransactions.filter((c) => c.status !== 'WAIVED');
  const totalCommissionEarned = activeCommissions.reduce((sum, c) => sum + c.commissionDueZmw, 0);
  const collectedCommissions = activeCommissions.reduce((sum, c) => sum + c.amountPaidZmw, 0);
  const outstandingCommissions = Math.max(0, totalCommissionEarned - collectedCommissions);
  const pendingVerificationPayments = state.paymentRecords.filter(
    (p) => p.verifiedStatus === 'PENDING_VERIFICATION'
  ).length;

  return {
    totalCustomers,
    totalProviders,
    pendingProviders,
    approvedProviders,
    totalRequests,
    newRequests,
    underReviewRequests,
    assignedJobs,
    inProgressJobs,
    completedJobs,
    cancelledJobs,
    totalCommissionEarned: Math.round(totalCommissionEarned * 100) / 100,
    collectedCommissions: Math.round(collectedCommissions * 100) / 100,
    outstandingCommissions: Math.round(outstandingCommissions * 100) / 100,
    pendingVerificationPayments,
  };
}

function formatError(error: unknown, fallback = 'An unexpected error occurred.'): string {
  if (error instanceof z.ZodError) {
    const issue = error.issues[0];
    if (!issue) return 'Please check the form inputs.';
    const field = issue.path.length > 0 ? `${issue.path.join('.')}: ` : '';
    return `${field}${issue.message}`;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

// Validation schemas
const uploadSchema = z.object({
  originalName: z.string().min(1).max(200),
  mimeType: z.string().min(1).max(100),
  base64Data: z.string().min(10).max(8_000_000),
});

const registerCustomerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(120),
  phone: z.string().trim().min(7, 'Phone number is required').max(30),
  email: z.string().trim().email('Valid email address is required').max(160),
  password: z.string().min(8, 'Password must be at least 8 characters').max(120),
  confirmPassword: z.string(),
  defaultLocation: z.string().trim().max(120).optional().default('Lusaka'),
}).refine((d) => d.password === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

const registerProviderSchema = z.object({
  businessName: z.string().trim().min(2, 'Business or provider name is required').max(140),
  contactPerson: z.string().trim().min(2, 'Contact person name is required').max(120),
  phone: z.string().trim().min(7, 'Phone number is required').max(30),
  email: z.string().trim().email('Valid email address is required').max(160),
  password: z.string().min(8, 'Password must be at least 8 characters').max(120),
  confirmPassword: z.string(),
  businessType: z.string().trim().min(2).max(80),
  serviceCategoryIds: z.array(z.string()).min(1, 'Select at least one service category'),
  servicesOffered: z.array(z.string()).min(1, 'List at least one service offered'),
  location: z.string().trim().min(2, 'Primary location is required').max(120),
  coverageAreas: z.array(z.string()).min(1, 'Provide at least one coverage area'),
  description: z.string().trim().min(15, 'Provide a brief description of your services').max(1500),
  qualifications: z.string().trim().max(500).optional().default(''),
  nrcOrRegNumber: z.string().trim().min(3, 'NRC or business registration number is required').max(80),
  documents: z.array(uploadSchema).max(4).optional().default([]),
}).refine((d) => d.password === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

const createRequestSchema = z.object({
  customerName: z.string().trim().min(2, 'Customer name is required').max(120),
  phone: z.string().trim().min(7, 'Phone number is required').max(30),
  email: z.string().trim().email('Valid email address is required').max(160),
  categoryId: z.string().min(1, 'Select a service category'),
  serviceId: z.string().min(1, 'Select a specific service'),
  location: z.string().trim().min(2, 'Location or town is required').max(160),
  preferredDate: z.string().trim().min(4, 'Preferred date is required').max(30),
  preferredTime: z.string().trim().min(2, 'Preferred time is required').max(30),
  description: z.string().trim().min(10, 'Please describe the work required').max(2500),
  attachments: z.array(uploadSchema).max(3).optional().default([]),
});

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16mb' }));

  // Initialize store lazily (just ensures file exists on first request)
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // --- PUBLIC CATALOG & SETTINGS ---
  app.get('/api/public/catalog', (_req, res) => {
    const state = loadStore();
    const categories = state.serviceCategories
      .filter((c) => c.visible)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const services = state.services
      .filter((s) => s.visible && categories.some((c) => c.id === s.categoryId))
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const reviews = state.customerReviews.slice(0, 8);
    res.json({
      categories,
      services,
      reviews,
      siteSettings: state.siteSettings,
    });
  });

  app.post('/api/public/contact', async (req, res) => {
    try {
      const schema = z.object({
        name: z.string().trim().min(2).max(120),
        phone: z.string().trim().min(7).max(30),
        email: z.string().trim().email().max(160),
        subject: z.string().trim().min(2).max(160),
        message: z.string().trim().min(8).max(2000),
      });
      const input = schema.parse(req.body);
      const enquiry = await mutateStore((state) => {
        const record = {
          id: generateId('enq'),
          ...input,
          status: 'new' as const,
          createdAt: new Date().toISOString(),
        };
        state.contactEnquiries.unshift(record);
        notifyAllAdmins(
          state,
          'New Contact Enquiry',
          `${input.name} sent an enquiry: ${input.subject}`,
          'contact_enquiry',
          record.id
        );
        return record;
      });
      res.status(201).json({ enquiry });
    } catch (error) {
      res.status(400).json({ error: formatError(error, 'Could not submit enquiry.') });
    }
  });

  // --- AI ASSISTANT ("Adrisah Assistant") ---
  app.post('/api/assistant/chat', async (req, res) => {
    try {
      const schema = z.object({
        message: z.string().trim().min(1, 'Message cannot be empty').max(2000),
        history: z
          .array(
            z.object({
              role: z.enum(['user', 'assistant']),
              text: z.string().max(2000),
            })
          )
          .max(12)
          .optional()
          .default([]),
      });
      const { message, history } = schema.parse(req.body);
      const result = await askAdrisahAssistant(message, history);
      res.json(result);
    } catch (error) {
      console.error('Assistant error:', error);
      res.status(502).json({
        error: formatError(error, 'Adrisah Assistant is temporarily unavailable. Please reach our support team directly.'),
      });
    }
  });

  // --- AUTHENTICATION & ADMIN BOOTSTRAP ---
  app.get('/api/auth/admin-status', (_req, res) => {
    const state = loadStore();
    const envConfigured = Boolean(process.env.ADMIN_PASSCODE?.trim());
    const hasClaimedAdmin = state.users.some((u) => u.role === 'admin');
    res.json({
      envPasscodeConfigured: envConfigured,
      adminClaimed: envConfigured || hasClaimedAdmin,
      needsFirstRunSetup: !envConfigured && !hasClaimedAdmin,
    });
  });

  app.post('/api/auth/admin/claim', async (req, res) => {
    try {
      if (process.env.ADMIN_PASSCODE?.trim()) {
        res.status(403).json({ error: 'Administrator passcode is already configured via environment settings.' });
        return;
      }
      const schema = z.object({
        fullName: z.string().trim().min(2).max(120),
        email: z.string().trim().email().max(160),
        password: z.string().min(8, 'Admin password must be at least 8 characters').max(120),
        confirmPassword: z.string(),
      }).refine((d) => d.password === d.confirmPassword, {
        message: 'Passwords do not match',
        path: ['confirmPassword'],
      });
      const input = schema.parse(req.body);
      const result = await mutateStore((state) => {
        if (state.users.some((u) => u.role === 'admin')) {
          throw new Error('Administrator account has already been claimed.');
        }
        const normalizedEmail = input.email.toLowerCase();
        if (state.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
          throw new Error('An account with this email already exists.');
        }
        const { passwordHash, passwordSalt } = hashPassword(input.password);
        const adminUser = {
          id: generateId('adm'),
          email: normalizedEmail,
          fullName: input.fullName,
          phone: '',
          role: 'admin' as const,
          status: 'active' as const,
          emailVerified: true,
          passwordHash,
          passwordSalt,
          createdAt: new Date().toISOString(),
        };
        state.users.push(adminUser);
        // Assign any queued admin-broadcast notifications to this first claimed admin
        for (const n of state.notifications) {
          if (n.recipientUserId === 'admin-broadcast') {
            n.recipientUserId = adminUser.id;
          }
        }
        const pub = sanitizeUser(adminUser);
        logAdminActivity(state, pub, 'ADMIN_CLAIMED', 'user', adminUser.id, 'First-run administrator account configured.');
        return pub;
      });
      const token = createSessionToken(result);
      res.status(201).json({ token, user: result });
    } catch (error) {
      res.status(400).json({ error: formatError(error, 'Could not initialize administrator account.') });
    }
  });

  app.post('/api/auth/admin/passcode-login', (req, res) => {
    const configured = process.env.ADMIN_PASSCODE?.trim();
    if (!configured) {
      res.status(400).json({ error: 'Environment admin passcode is not configured.' });
      return;
    }
    const provided = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
    const a = Buffer.from(provided);
    const b = Buffer.from(configured);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      res.status(401).json({ error: 'Invalid administrator passcode.' });
      return;
    }
    const adminUser = {
      id: 'env-admin',
      email: 'admin@adrisahsolutions.zm',
      fullName: 'Adrisah Administrator',
      phone: '',
      role: 'admin' as const,
      status: 'active' as const,
      emailVerified: true,
      createdAt: new Date().toISOString(),
    };
    const token = createSessionToken(adminUser);
    res.json({ token, user: adminUser });
  });

  app.post('/api/auth/register/customer', async (req, res) => {
    try {
      const input = registerCustomerSchema.parse(req.body);
      const user = await mutateStore((state) => {
        const normalizedEmail = input.email.toLowerCase();
        if (state.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
          throw new Error('An account with this email already exists.');
        }
        const { passwordHash, passwordSalt } = hashPassword(input.password);
        const now = new Date().toISOString();
        const created = {
          id: generateId('cus'),
          email: normalizedEmail,
          fullName: input.fullName,
          phone: input.phone,
          role: 'customer' as const,
          status: 'active' as const,
          emailVerified: false,
          passwordHash,
          passwordSalt,
          createdAt: now,
        };
        state.users.push(created);
        state.customerProfiles.push({
          userId: created.id,
          defaultLocation: input.defaultLocation,
          preferredContact: 'WhatsApp',
          notes: '',
          createdAt: now,
        });
        pushNotification(state, {
          recipientUserId: created.id,
          recipientRole: 'customer',
          title: 'Welcome to Adrisah Solutions',
          message: 'Your customer account is active. You can now submit service requests and track provider assignments.',
          type: 'welcome',
        });
        notifyAllAdmins(
          state,
          'New Customer Registered',
          `${input.fullName} (${input.email}) created a customer account.`,
          'new_customer',
          created.id
        );
        return sanitizeUser(created);
      });
      const token = createSessionToken(user);
      res.status(201).json({ token, user });
    } catch (error) {
      res.status(400).json({ error: formatError(error, 'Registration failed.') });
    }
  });

  app.post('/api/auth/register/provider', async (req, res) => {
    try {
      const input = registerProviderSchema.parse(req.body);
      const uploadedDocs: UploadedDocument[] = [];
      for (const doc of input.documents) {
        uploadedDocs.push(saveBase64Upload(doc.originalName, doc.mimeType, doc.base64Data));
      }
      const result = await mutateStore((state) => {
        const normalizedEmail = input.email.toLowerCase();
        if (state.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
          throw new Error('An account with this email already exists.');
        }
        const { passwordHash, passwordSalt } = hashPassword(input.password);
        const now = new Date().toISOString();
        const created = {
          id: generateId('prv'),
          email: normalizedEmail,
          fullName: input.contactPerson,
          phone: input.phone,
          role: 'provider' as const,
          status: 'active' as const,
          emailVerified: false,
          passwordHash,
          passwordSalt,
          createdAt: now,
        };
        state.users.push(created);
        const globalRule = state.commissionSettings.find((s) => s.scope === 'global');
        state.providerProfiles.push({
          userId: created.id,
          businessName: input.businessName,
          contactPerson: input.contactPerson,
          businessType: input.businessType,
          serviceCategoryIds: input.serviceCategoryIds,
          servicesOffered: input.servicesOffered,
          location: input.location,
          coverageAreas: input.coverageAreas,
          description: input.description,
          qualifications: input.qualifications,
          nrcOrRegNumber: input.nrcOrRegNumber,
          approvalStatus: 'pending',
          logoUrl: '',
          documents: uploadedDocs,
          defaultCommissionType: globalRule?.type || 'percentage',
          defaultCommissionValue: globalRule?.value || 10,
          createdAt: now,
          updatedAt: now,
        });
        pushNotification(state, {
          recipientUserId: created.id,
          recipientRole: 'provider',
          title: 'Application Received',
          message: `Thank you for applying, ${input.businessName}. Your profile is currently PENDING APPROVAL while our team verifies your details.`,
          type: 'provider_application',
        });
        notifyAllAdmins(
          state,
          'New Provider Application',
          `${input.businessName} (${input.location}) applied to join the Adrisah provider network.`,
          'provider_application',
          created.id
        );
        return sanitizeUser(created);
      });
      const token = createSessionToken(result);
      res.status(201).json({ token, user: result });
    } catch (error) {
      res.status(400).json({ error: formatError(error, 'Provider registration failed.') });
    }
  });

  app.post('/api/auth/login', (req, res) => {
    try {
      const schema = z.object({
        email: z.string().trim().email(),
        password: z.string().min(1),
      });
      const { email, password } = schema.parse(req.body);
      const state = loadStore();
      const user = state.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
      if (!user || !verifyPassword(password, user.passwordHash, user.passwordSalt)) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }
      if (user.status !== 'active') {
        res.status(403).json({ error: 'This account has been suspended. Please contact Adrisah Solutions support.' });
        return;
      }
      const pub = sanitizeUser(user);
      const token = createSessionToken(pub);
      res.json({ token, user: pub });
    } catch (error) {
      res.status(400).json({ error: formatError(error, 'Sign in failed.') });
    }
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    const state = loadStore();
    const user = req.authUser!;
    const customerProfile =
      user.role === 'customer'
        ? state.customerProfiles.find((c) => c.userId === user.id)
        : undefined;
    const providerProfile =
      user.role === 'provider'
        ? state.providerProfiles.find((p) => p.userId === user.id)
        : undefined;
    res.json({ user, customerProfile, providerProfile });
  });

  app.patch('/api/auth/profile', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const schema = z.object({
        fullName: z.string().trim().min(2).max(120).optional(),
        phone: z.string().trim().min(7).max(30).optional(),
        defaultLocation: z.string().trim().max(120).optional(),
        preferredContact: z.string().trim().max(40).optional(),
        description: z.string().trim().max(1500).optional(),
        coverageAreas: z.array(z.string()).optional(),
        qualifications: z.string().trim().max(500).optional(),
      });
      const input = schema.parse(req.body);
      const userId = req.authUser!.id;
      const updated = await mutateStore((state) => {
        const u = state.users.find((x) => x.id === userId);
        if (!u) throw new Error('User not found.');
        if (input.fullName) u.fullName = input.fullName;
        if (input.phone) u.phone = input.phone;
        if (u.role === 'customer') {
          let cp = state.customerProfiles.find((c) => c.userId === userId);
          if (!cp) {
            cp = { userId, defaultLocation: 'Lusaka', preferredContact: 'WhatsApp', notes: '', createdAt: new Date().toISOString() };
            state.customerProfiles.push(cp);
          }
          if (input.defaultLocation !== undefined) cp.defaultLocation = input.defaultLocation;
          if (input.preferredContact !== undefined) cp.preferredContact = input.preferredContact;
        }
        if (u.role === 'provider') {
          const pp = state.providerProfiles.find((p) => p.userId === userId);
          if (pp) {
            if (input.fullName) pp.contactPerson = input.fullName;
            if (input.description !== undefined) pp.description = input.description;
            if (input.coverageAreas) pp.coverageAreas = input.coverageAreas;
            if (input.qualifications !== undefined) pp.qualifications = input.qualifications;
            pp.updatedAt = new Date().toISOString();
          }
        }
        return sanitizeUser(u);
      });
      res.json({ user: updated });
    } catch (error) {
      res.status(400).json({ error: formatError(error, 'Could not update profile.') });
    }
  });

  // --- AUTHORIZED FILE DOWNLOADS ---
  app.get('/api/uploads/:fileId', requireAuth, (req: AuthedRequest, res) => {
    const fileId = path.basename(req.params.fileId);
    const resolved = path.resolve(UPLOADS_DIR, fileId);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'File not found.' });
      return;
    }
    const user = req.authUser!;
    const state = loadStore();
    if (user.role !== 'admin') {
      const ownsRequestFile = state.serviceRequests.some(
        (r) =>
          r.customerUserId === user.id && r.attachments.some((a) => a.id === fileId)
      );
      const assignedRequestFile =
        user.role === 'provider' &&
        state.providerAssignments.some(
          (a) =>
            a.providerUserId === user.id &&
            state.serviceRequests.some(
              (r) => r.id === a.requestId && r.attachments.some((f) => f.id === fileId)
            )
        );
      const ownsProviderDoc =
        user.role === 'provider' &&
        state.providerProfiles.some(
          (p) => p.userId === user.id && p.documents.some((d) => d.id === fileId)
        );
      if (!ownsRequestFile && !assignedRequestFile && !ownsProviderDoc) {
        res.status(403).json({ error: 'Access denied to this document.' });
        return;
      }
    }
    res.sendFile(resolved);
  });

  // --- NOTIFICATIONS (ALL AUTHENTICATED ROLES) ---
  app.get('/api/notifications', requireAuth, (req: AuthedRequest, res) => {
    const state = loadStore();
    const user = req.authUser!;
    const items = state.notifications.filter((n) => {
      if (user.role === 'admin') {
        return n.recipientUserId === user.id || n.recipientUserId === 'admin-broadcast';
      }
      return n.recipientUserId === user.id;
    });
    res.json({ notifications: items.slice(0, 60) });
  });

  app.post('/api/notifications/mark-read', requireAuth, async (req: AuthedRequest, res) => {
    const user = req.authUser!;
    await mutateStore((state) => {
      for (const n of state.notifications) {
        const isMine =
          user.role === 'admin'
            ? n.recipientUserId === user.id || n.recipientUserId === 'admin-broadcast'
            : n.recipientUserId === user.id;
        if (isMine && (!req.body?.id || n.id === req.body.id)) {
          n.read = true;
        }
      }
    });
    res.json({ ok: true });
  });

  // --- SERVICE REQUESTS (CUSTOMER SUBMIT & TRACK) ---
  app.post('/api/requests', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const user = req.authUser!;
      if (user.role === 'provider') {
        res.status(403).json({ error: 'Please use a customer account to submit service requests.' });
        return;
      }
      const input = createRequestSchema.parse(req.body);
      const attachments: UploadedDocument[] = [];
      for (const att of input.attachments) {
        attachments.push(saveBase64Upload(att.originalName, att.mimeType, att.base64Data));
      }
      const created = await mutateStore((state) => {
        const category = state.serviceCategories.find((c) => c.id === input.categoryId);
        const service = state.services.find((s) => s.id === input.serviceId);
        if (!category || !service) {
          throw new Error('Selected service category or service was not found.');
        }
        const now = new Date().toISOString();
        const ref = nextReferenceNumber(state);
        const record = {
          id: generateId('req'),
          referenceNumber: ref,
          customerUserId: user.id,
          customerName: input.customerName,
          phone: input.phone,
          email: input.email,
          categoryId: input.categoryId,
          serviceId: input.serviceId,
          location: input.location,
          preferredDate: input.preferredDate,
          preferredTime: input.preferredTime,
          description: input.description,
          attachments,
          status: 'NEW REQUEST' as const,
          internalNotes: '',
          releaseProviderToCustomer: false,
          createdAt: now,
          updatedAt: now,
        };
        state.serviceRequests.unshift(record);
        pushNotification(state, {
          recipientUserId: user.id,
          recipientRole: user.role,
          title: `Request ${ref} Received`,
          message: `Thank you for choosing Adrisah Solutions. Your request for ${service.title} has been received successfully and is awaiting coordinator review.`,
          type: 'request_received',
          relatedId: record.id,
        });
        notifyAllAdmins(
          state,
          `New Request: ${ref}`,
          `${input.customerName} requested ${service.title} in ${input.location}.`,
          'new_request',
          record.id
        );
        return enrichRequest(state, record, user.role);
      });
      res.status(201).json({ request: created });
    } catch (error) {
      res.status(400).json({ error: formatError(error, 'Could not submit service request.') });
    }
  });

  app.get('/api/customer/dashboard', requireRole('customer'), (req: AuthedRequest, res) => {
    const state = loadStore();
    const userId = req.authUser!.id;
    const requests = state.serviceRequests
      .filter((r) => r.customerUserId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((r) => enrichRequest(state, r, 'customer'));
    const profile = state.customerProfiles.find((c) => c.userId === userId);
    const reviews = state.customerReviews.filter((r) => r.customerUserId === userId);
    res.json({ requests, profile, reviews });
  });

  app.post('/api/customer/reviews', requireRole('customer'), async (req: AuthedRequest, res) => {
    try {
      const schema = z.object({
        requestId: z.string().min(1),
        rating: z.number().int().min(1).max(5),
        comment: z.string().trim().min(5).max(1000),
      });
      const input = schema.parse(req.body);
      const user = req.authUser!;
      const review = await mutateStore((state) => {
        const sr = state.serviceRequests.find((r) => r.id === input.requestId && r.customerUserId === user.id);
        if (!sr || sr.status !== 'COMPLETED') {
          throw new Error('Reviews can only be submitted for your completed service requests.');
        }
        if (state.customerReviews.some((rv) => rv.requestId === sr.id)) {
          throw new Error('A review has already been submitted for this request.');
        }
        const job = state.jobRecords.find((j) => j.requestId === sr.id);
        const asg = state.providerAssignments.find((a) => a.requestId === sr.id);
        const srv = state.services.find((s) => s.id === sr.serviceId);
        const record = {
          id: generateId('rev'),
          requestId: sr.id,
          customerUserId: user.id,
          customerName: user.fullName,
          providerUserId: job?.providerUserId || asg?.providerUserId || '',
          serviceTitle: srv?.title || 'Service',
          rating: input.rating,
          comment: input.comment,
          createdAt: new Date().toISOString(),
        };
        state.customerReviews.unshift(record);
        if (job) job.customerRatingSubmitted = true;
        return record;
      });
      res.status(201).json({ review });
    } catch (error) {
      res.status(400).json({ error: formatError(error, 'Could not submit review.') });
    }
  });

  // --- PROVIDER PORTAL (STRICTLY ISOLATED TO ASSIGNED JOBS ONLY) ---
  app.get('/api/provider/dashboard', requireRole('provider'), (req: AuthedRequest, res) => {
    const state = loadStore();
    const userId = req.authUser!.id;
    const profile = state.providerProfiles.find((p) => p.userId === userId);
    const myAssignments = state.providerAssignments.filter((a) => a.providerUserId === userId);
    const assignedRequestIds = new Set(myAssignments.map((a) => a.requestId));

    const assignedRequests = state.serviceRequests
      .filter((r) => assignedRequestIds.has(r.id))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((r) => enrichRequest(state, r, 'provider'));

    const commissions = state.commissionTransactions
      .filter((c) => c.providerUserId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((c) => {
        const sr = state.serviceRequests.find((r) => r.id === c.requestId);
        return {
          ...c,
          referenceNumber: sr?.referenceNumber || 'N/A',
        };
      });

    const payments = state.paymentRecords
      .filter((p) => p.providerUserId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    res.json({ profile, assignedRequests, commissions, payments });
  });

  app.post('/api/provider/assignments/:assignmentId/respond', requireRole('provider'), async (req: AuthedRequest, res) => {
    try {
      const schema = z.object({
        decision: z.enum(['accepted', 'declined', 'completed']),
        notes: z.string().trim().max(1000).optional().default(''),
      });
      const input = schema.parse(req.body);
      const user = req.authUser!;
      const updated = await mutateStore((state) => {
        const asg = state.providerAssignments.find(
          (a) => a.id === req.params.assignmentId && a.providerUserId === user.id
        );
        if (!asg) throw new Error('Assigned job not found.');
        const sr = state.serviceRequests.find((r) => r.id === asg.requestId);
        if (!sr) throw new Error('Related service request not found.');
        asg.status = input.decision;
        asg.providerNotes = input.notes || asg.providerNotes;
        asg.respondedAt = new Date().toISOString();
        if (input.decision === 'accepted' && sr.status === 'PROVIDER ASSIGNED') {
          sr.status = 'IN PROGRESS';
          sr.updatedAt = new Date().toISOString();
        }
        const pp = state.providerProfiles.find((p) => p.userId === user.id);
        notifyAllAdmins(
          state,
          `Provider ${input.decision.toUpperCase()}: ${sr.referenceNumber}`,
          `${pp?.businessName || user.fullName} marked assignment as ${input.decision}. ${input.notes}`.trim(),
          'provider_response',
          sr.id
        );
        return asg;
      });
      res.json({ assignment: updated });
    } catch (error) {
      res.status(400).json({ error: formatError(error, 'Could not update assignment.') });
    }
  });

  app.post('/api/provider/commissions/:commissionId/submit-payment', requireRole('provider'), async (req: AuthedRequest, res) => {
    try {
      const schema = z.object({
        amountZmw: z.number().positive('Amount must be greater than zero'),
        method: z.enum(['Mobile Money', 'Bank Transfer', 'Cash', 'Other']),
        transactionReference: z.string().trim().min(3, 'Transaction reference is required').max(100),
        notes: z.string().trim().max(500).optional().default(''),
      });
      const input = schema.parse(req.body);
      const user = req.authUser!;
      const payment = await mutateStore((state) => {
        const tx = state.commissionTransactions.find(
          (c) => c.id === req.params.commissionId && c.providerUserId === user.id
        );
        if (!tx) throw new Error('Commission record not found.');
        const record = {
          id: generateId('pay'),
          commissionTransactionId: tx.id,
          providerUserId: user.id,
          amountZmw: Math.round(input.amountZmw * 100) / 100,
          method: input.method,
          transactionReference: input.transactionReference,
          notes: input.notes,
          verifiedStatus: 'PENDING_VERIFICATION' as const, // NEVER auto-marked as PAID!
          recordedByUserId: user.id,
          createdAt: new Date().toISOString(),
        };
        state.paymentRecords.unshift(record);
        const pp = state.providerProfiles.find((p) => p.userId === user.id);
        notifyAllAdmins(
          state,
          'Commission Payment Submitted',
          `${pp?.businessName || user.fullName} submitted K${record.amountZmw.toFixed(2)} (${record.method}, ref: ${record.transactionReference}) awaiting manual verification.`,
          'commission_payment',
          record.id
        );
        return record;
      });
      res.status(201).json({ payment });
    } catch (error) {
      res.status(400).json({ error: formatError(error, 'Could not submit payment record.') });
    }
  });

  // --- ADMIN CONTROL CENTRE ---
  app.get('/api/admin/overview', requireRole('admin'), (_req, res) => {
    const state = loadStore();
    const stats = buildAdminStats(state);
    const requests = state.serviceRequests
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((r) => enrichRequest(state, r, 'admin'));
    const providers = state.providerProfiles.map((p) => {
      const u = state.users.find((x) => x.id === p.userId);
      const completedJobs = state.jobRecords.filter((j) => j.providerUserId === p.userId).length;
      const totalCommissionDue = state.commissionTransactions
        .filter((c) => c.providerUserId === p.userId && c.status !== 'WAIVED')
        .reduce((sum, c) => sum + c.commissionDueZmw, 0);
      const totalCommissionPaid = state.commissionTransactions
        .filter((c) => c.providerUserId === p.userId && c.status !== 'WAIVED')
        .reduce((sum, c) => sum + c.amountPaidZmw, 0);
      return {
        ...p,
        email: u?.email || '',
        phone: u?.phone || '',
        accountStatus: u?.status || 'active',
        completedJobs,
        totalCommissionDue: Math.round(totalCommissionDue * 100) / 100,
        totalCommissionPaid: Math.round(totalCommissionPaid * 100) / 100,
      };
    });
    const customers = state.users
      .filter((u) => u.role === 'customer')
      .map((u) => {
        const cp = state.customerProfiles.find((c) => c.userId === u.id);
        const reqCount = state.serviceRequests.filter((r) => r.customerUserId === u.id).length;
        return {
          ...sanitizeUser(u),
          defaultLocation: cp?.defaultLocation || '',
          requestCount: reqCount,
        };
      });
    const commissions = state.commissionTransactions
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((c) => {
        const sr = state.serviceRequests.find((r) => r.id === c.requestId);
        const pp = state.providerProfiles.find((p) => p.userId === c.providerUserId);
        return {
          ...c,
          referenceNumber: sr?.referenceNumber || 'N/A',
          providerBusinessName: pp?.businessName || 'Provider',
        };
      });
    const payments = state.paymentRecords
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((p) => {
        const pp = state.providerProfiles.find((pr) => pr.userId === p.providerUserId);
        const tx = state.commissionTransactions.find((c) => c.id === p.commissionTransactionId);
        const sr = tx ? state.serviceRequests.find((r) => r.id === tx.requestId) : undefined;
        return {
          ...p,
          providerBusinessName: pp?.businessName || 'Provider',
          referenceNumber: sr?.referenceNumber || 'N/A',
        };
      });

    res.json({
      stats,
      requests,
      providers,
      customers,
      categories: state.serviceCategories.sort((a, b) => a.sortOrder - b.sortOrder),
      services: state.services.sort((a, b) => a.sortOrder - b.sortOrder),
      commissionSettings: state.commissionSettings,
      commissions,
      payments,
      reviews: state.customerReviews,
      chatbotKnowledge: state.chatbotKnowledge,
      contactEnquiries: state.contactEnquiries,
      activityLogs: state.adminActivityLogs.slice(0, 100),
      siteSettings: state.siteSettings,
    });
  });

  // Update request status / notes / provider release
  app.patch('/api/admin/requests/:requestId', requireRole('admin'), async (req: AuthedRequest, res) => {
    try {
      const schema = z.object({
        status: z
          .enum([
            'NEW REQUEST',
            'UNDER REVIEW',
            'PROVIDER ASSIGNED',
            'QUOTATION SENT',
            'IN PROGRESS',
            'COMPLETED',
            'CANCELLED',
          ])
          .optional(),
        internalNotes: z.string().max(3000).optional(),
        releaseProviderToCustomer: z.boolean().optional(),
      });
      const input = schema.parse(req.body);
      const admin = req.authUser!;
      const updated = await mutateStore((state) => {
        const sr = state.serviceRequests.find((r) => r.id === req.params.requestId);
        if (!sr) throw new Error('Service request not found.');
        if (input.status) {
          sr.status = input.status as RequestStatus;
          pushNotification(state, {
            recipientUserId: sr.customerUserId,
            recipientRole: 'customer',
            title: `Update on ${sr.referenceNumber}`,
            message: `Your service request status has been updated to: ${input.status}.`,
            type: 'status_update',
            relatedId: sr.id,
          });
        }
        if (input.internalNotes !== undefined) sr.internalNotes = input.internalNotes;
        if (input.releaseProviderToCustomer !== undefined) {
          sr.releaseProviderToCustomer = input.releaseProviderToCustomer;
        }
        sr.updatedAt = new Date().toISOString();
        logAdminActivity(
          state,
          admin,
          'UPDATE_REQUEST',
          'service_request',
          sr.id,
          `Updated ${sr.referenceNumber}: status=${sr.status}, releaseProvider=${sr.releaseProviderToCustomer}`
        );
        return enrichRequest(state, sr, 'admin');
      });
      res.json({ request: updated });
    } catch (error) {
      res.status(400).json({ error: formatError(error, 'Could not update request.') });
    }
  });

  // Assign approved provider to request
  app.post('/api/admin/requests/:requestId/assign-provider', requireRole('admin'), async (req: AuthedRequest, res) => {
    try {
      const schema = z.object({
        providerUserId: z.string().min(1),
        releaseToCustomer: z.boolean().optional().default(true),
      });
      const input = schema.parse(req.body);
      const admin = req.authUser!;
      const updated = await mutateStore((state) => {
        const sr = state.serviceRequests.find((r) => r.id === req.params.requestId);
        if (!sr) throw new Error('Service request not found.');
        const pp = state.providerProfiles.find((p) => p.userId === input.providerUserId);
        if (!pp || pp.approvalStatus !== 'approved') {
          throw new Error('Only approved providers can be assigned to customer requests.');
        }
        const now = new Date().toISOString();
        state.providerAssignments.unshift({
          id: generateId('asg'),
          requestId: sr.id,
          providerUserId: input.providerUserId,
          assignedByAdminId: admin.id,
          status: 'assigned',
          providerNotes: '',
          assignedAt: now,
        });
        sr.status = 'PROVIDER ASSIGNED';
        sr.releaseProviderToCustomer = input.releaseToCustomer;
        sr.updatedAt = now;
        const srv = state.services.find((s) => s.id === sr.serviceId);
        pushNotification(state, {
          recipientUserId: input.providerUserId,
          recipientRole: 'provider',
          title: `New Job Assigned: ${sr.referenceNumber}`,
          message: `You have been assigned to ${srv?.title || 'a service'} in ${sr.location} for ${sr.preferredDate}. Please accept or respond in your dashboard.`,
          type: 'job_assigned',
          relatedId: sr.id,
        });
        pushNotification(state, {
          recipientUserId: sr.customerUserId,
          recipientRole: 'customer',
          title: `Provider Assigned to ${sr.referenceNumber}`,
          message: `Adrisah Solutions has matched a vetted service provider to your request.`,
          type: 'provider_assigned',
          relatedId: sr.id,
        });
        logAdminActivity(
          state,
          admin,
          'ASSIGN_PROVIDER',
          'service_request',
          sr.id,
          `Assigned ${pp.businessName} to ${sr.referenceNumber}`
        );
        return enrichRequest(state, sr, 'admin');
      });
      res.json({ request: updated });
    } catch (error) {
      res.status(400).json({ error: formatError(error, 'Could not assign provider.') });
    }
  });

  // Record quotation
  app.post('/api/admin/requests/:requestId/quotation', requireRole('admin'), async (req: AuthedRequest, res) => {
    try {
      const schema = z.object({
        amountZmw: z.number().positive('Quotation amount must be positive'),
        scopeNotes: z.string().trim().min(3).max(1500),
        validUntil: z.string().trim().min(4).max(30),
      });
      const input = schema.parse(req.body);
      const admin = req.authUser!;
      const updated = await mutateStore((state) => {
        const sr = state.serviceRequests.find((r) => r.id === req.params.requestId);
        if (!sr) throw new Error('Service request not found.');
        const now = new Date().toISOString();
        state.quotations.unshift({
          id: generateId('qt'),
          requestId: sr.id,
          amountZmw: Math.round(input.amountZmw * 100) / 100,
          scopeNotes: input.scopeNotes,
          validUntil: input.validUntil,
          status: 'issued',
          createdByAdminId: admin.id,
          createdAt: now,
        });
        if (sr.status === 'NEW REQUEST' || sr.status === 'UNDER REVIEW' || sr.status === 'PROVIDER ASSIGNED') {
          sr.status = 'QUOTATION SENT';
        }
        sr.updatedAt = now;
        pushNotification(state, {
          recipientUserId: sr.customerUserId,
          recipientRole: 'customer',
          title: `Quotation Available: ${sr.referenceNumber}`,
          message: `A quotation of K${input.amountZmw.toLocaleString('en-ZM')} is now available in your dashboard.`,
          type: 'quotation_available',
          relatedId: sr.id,
        });
        logAdminActivity(state, admin, 'ISSUE_QUOTATION', 'service_request', sr.id, `Issued K${input.amountZmw} quote on ${sr.referenceNumber}`);
        return enrichRequest(state, sr, 'admin');
      });
      res.json({ request: updated });
    } catch (error) {
      res.status(400).json({ error: formatError(error, 'Could not save quotation.') });
    }
  });

  // Confirm job completion & auto-calculate commission transaction
  app.post('/api/admin/requests/:requestId/complete', requireRole('admin'), async (req: AuthedRequest, res) => {
    try {
      const schema = z.object({
        agreedJobValueZmw: z.number().positive('Agreed job value must be greater than 0'),
        completionNotes: z.string().trim().max(1500).optional().default(''),
        overrideCommissionType: z.enum(['percentage', 'fixed']).optional(),
        overrideCommissionValue: z.number().min(0).optional(),
      });
      const input = schema.parse(req.body);
      const admin = req.authUser!;
      const updated = await mutateStore((state) => {
        const sr = state.serviceRequests.find((r) => r.id === req.params.requestId);
        if (!sr) throw new Error('Service request not found.');
        const asg = state.providerAssignments
          .filter((a) => a.requestId === sr.id)
          .sort((a, b) => b.assignedAt.localeCompare(a.assignedAt))[0];
        if (!asg) throw new Error('Assign a service provider before confirming job completion.');
        const now = new Date().toISOString();
        sr.status = 'COMPLETED';
        sr.updatedAt = now;
        asg.status = 'completed';

        const jobId = generateId('job');
        state.jobRecords.unshift({
          id: jobId,
          requestId: sr.id,
          providerUserId: asg.providerUserId,
          agreedJobValueZmw: Math.round(input.agreedJobValueZmw * 100) / 100,
          completionNotes: input.completionNotes,
          completedAt: now,
          confirmedByAdminId: admin.id,
          customerRatingSubmitted: false,
        });

        const rule =
          input.overrideCommissionType && input.overrideCommissionValue !== undefined
            ? { type: input.overrideCommissionType, value: input.overrideCommissionValue }
            : resolveCommissionRule(state, asg.providerUserId, sr.categoryId);

        const { commissionDueZmw, providerShareZmw } = calculateCommission(
          input.agreedJobValueZmw,
          rule.type,
          rule.value
        );

        const existingTx = state.commissionTransactions.find((c) => c.requestId === sr.id);
        if (!existingTx) {
          state.commissionTransactions.unshift({
            id: generateId('com'),
            requestId: sr.id,
            jobRecordId: jobId,
            providerUserId: asg.providerUserId,
            serviceValueZmw: Math.round(input.agreedJobValueZmw * 100) / 100,
            commissionType: rule.type,
            commissionRateOrFixed: rule.value,
            commissionDueZmw,
            providerShareZmw,
            amountPaidZmw: 0,
            status: 'PENDING',
            createdAt: now,
            updatedAt: now,
          });
        }

        pushNotification(state, {
          recipientUserId: sr.customerUserId,
          recipientRole: 'customer',
          title: `Request ${sr.referenceNumber} Completed`,
          message: 'Adrisah Solutions has confirmed completion of your service. You may leave a review in your dashboard.',
          type: 'job_completed',
          relatedId: sr.id,
        });
        pushNotification(state, {
          recipientUserId: asg.providerUserId,
          recipientRole: 'provider',
          title: `Commission Obligation Recorded: ${sr.referenceNumber}`,
          message: `Job value K${input.agreedJobValueZmw.toLocaleString('en-ZM')} confirmed. Agreed Adrisah commission due: K${commissionDueZmw.toFixed(2)}.`,
          type: 'commission_reminder',
          relatedId: sr.id,
        });
        logAdminActivity(
          state,
          admin,
          'CONFIRM_COMPLETION',
          'service_request',
          sr.id,
          `Completed ${sr.referenceNumber} · Value K${input.agreedJobValueZmw} · Commission K${commissionDueZmw}`
        );
        return enrichRequest(state, sr, 'admin');
      });
      res.json({ request: updated });
    } catch (error) {
      res.status(400).json({ error: formatError(error, 'Could not confirm job completion.') });
    }
  });

  // Record manual commission payment (admin can mark directly verified, or leave pending)
  app.post('/api/admin/commissions/:commissionId/payments', requireRole('admin'), async (req: AuthedRequest, res) => {
    try {
      const schema = z.object({
        amountZmw: z.number().positive(),
        method: z.enum(['Mobile Money', 'Bank Transfer', 'Cash', 'Other']),
        transactionReference: z.string().trim().min(2).max(120),
        notes: z.string().trim().max(500).optional().default(''),
        confirmReceived: z.boolean().default(true),
      });
      const input = schema.parse(req.body);
      const admin = req.authUser!;
      const payment = await mutateStore((state) => {
        const tx = state.commissionTransactions.find((c) => c.id === req.params.commissionId);
        if (!tx) throw new Error('Commission record not found.');
        const now = new Date().toISOString();
        const record = {
          id: generateId('pay'),
          commissionTransactionId: tx.id,
          providerUserId: tx.providerUserId,
          amountZmw: Math.round(input.amountZmw * 100) / 100,
          method: input.method,
          transactionReference: input.transactionReference,
          notes: input.notes,
          verifiedStatus: input.confirmReceived ? ('VERIFIED' as const) : ('PENDING_VERIFICATION' as const),
          recordedByUserId: admin.id,
          verifiedByAdminId: input.confirmReceived ? admin.id : undefined,
          createdAt: now,
          verifiedAt: input.confirmReceived ? now : undefined,
        };
        state.paymentRecords.unshift(record);
        if (input.confirmReceived) {
          recalculateCommissionPaymentStatus(state, tx);
        }
        logAdminActivity(
          state,
          admin,
          'RECORD_PAYMENT',
          'payment_record',
          record.id,
          `Recorded K${record.amountZmw} (${record.method}, ref: ${record.transactionReference}) · verified=${input.confirmReceived}`
        );
        return record;
      });
      res.status(201).json({ payment });
    } catch (error) {
      res.status(400).json({ error: formatError(error, 'Could not record payment.') });
    }
  });

  // Admin manually verifies or rejects a submitted payment receipt
  app.patch('/api/admin/payments/:paymentId/verify', requireRole('admin'), async (req: AuthedRequest, res) => {
    try {
      const schema = z.object({
        status: z.enum(['VERIFIED', 'REJECTED']),
        notes: z.string().trim().max(500).optional(),
      });
      const input = schema.parse(req.body);
      const admin = req.authUser!;
      const payment = await mutateStore((state) => {
        const pay = state.paymentRecords.find((p) => p.id === req.params.paymentId);
        if (!pay) throw new Error('Payment record not found.');
        pay.verifiedStatus = input.status;
        pay.verifiedByAdminId = admin.id;
        pay.verifiedAt = new Date().toISOString();
        if (input.notes) pay.notes = input.notes;
        const tx = state.commissionTransactions.find((c) => c.id === pay.commissionTransactionId);
        if (tx) {
          recalculateCommissionPaymentStatus(state, tx);
        }
        pushNotification(state, {
          recipientUserId: pay.providerUserId,
          recipientRole: 'provider',
          title: `Payment ${input.status === 'VERIFIED' ? 'Verified' : 'Rejected'}`,
          message: `Your commission payment of K${pay.amountZmw.toFixed(2)} (ref: ${pay.transactionReference}) was ${input.status.toLowerCase()} by Adrisah Solutions.`,
          type: 'payment_verified',
          relatedId: pay.id,
        });
        logAdminActivity(state, admin, 'VERIFY_PAYMENT', 'payment_record', pay.id, `Payment ${pay.transactionReference} marked ${input.status}`);
        return pay;
      });
      res.json({ payment });
    } catch (error) {
      res.status(400).json({ error: formatError(error, 'Could not verify payment.') });
    }
  });

  // Commission settings management
  app.post('/api/admin/commission-settings', requireRole('admin'), async (req: AuthedRequest, res) => {
    try {
      const schema = z.object({
        scope: z.enum(['global', 'category', 'provider']),
        categoryId: z.string().optional(),
        providerUserId: z.string().optional(),
        type: z.enum(['percentage', 'fixed']),
        value: z.number().min(0),
      });
      const input = schema.parse(req.body);
      const admin = req.authUser!;
      const setting = await mutateStore((state) => {
        const existing = state.commissionSettings.find(
          (s) =>
            s.scope === input.scope &&
            s.categoryId === input.categoryId &&
            s.providerUserId === input.providerUserId
        );
        const now = new Date().toISOString();
        if (existing) {
          existing.type = input.type;
          existing.value = input.value;
          existing.updatedAt = now;
          return existing;
        }
        const created = {
          id: generateId('cs'),
          ...input,
          updatedAt: now,
        };
        state.commissionSettings.push(created);
        if (input.scope === 'provider' && input.providerUserId) {
          const pp = state.providerProfiles.find((p) => p.userId === input.providerUserId);
          if (pp) {
            pp.defaultCommissionType = input.type;
            pp.defaultCommissionValue = input.value;
          }
        }
        logAdminActivity(state, admin, 'UPDATE_COMMISSION_RULE', 'commission_setting', created.id, `${input.scope} rule set to ${input.value} (${input.type})`);
        return created;
      });
      res.json({ setting });
    } catch (error) {
      res.status(400).json({ error: formatError(error, 'Could not update commission rule.') });
    }
  });

  // Waive commission if admin decides
  app.patch('/api/admin/commissions/:commissionId/status', requireRole('admin'), async (req: AuthedRequest, res) => {
    try {
      const schema = z.object({
        status: z.enum(['PENDING', 'PARTIAL', 'PAID', 'WAIVED']),
      });
      const { status } = schema.parse(req.body);
      const admin = req.authUser!;
      const tx = await mutateStore((state) => {
        const item = state.commissionTransactions.find((c) => c.id === req.params.commissionId);
        if (!item) throw new Error('Commission not found.');
        if (status === 'PAID' && item.amountPaidZmw < item.commissionDueZmw) {
          throw new Error('To mark a commission as PAID, please record and verify the payment receipt first.');
        }
        item.status = status as CommissionStatus;
        item.updatedAt = new Date().toISOString();
        logAdminActivity(state, admin, 'UPDATE_COMMISSION_STATUS', 'commission', item.id, `Commission status updated to ${status}`);
        return item;
      });
      res.json({ commission: tx });
    } catch (error) {
      res.status(400).json({ error: formatError(error, 'Could not update commission status.') });
    }
  });

  // Provider management (approve / reject / suspend / edit commission)
  app.patch('/api/admin/providers/:providerUserId', requireRole('admin'), async (req: AuthedRequest, res) => {
    try {
      const schema = z.object({
        approvalStatus: z.enum(['pending', 'approved', 'rejected', 'suspended']).optional(),
        defaultCommissionType: z.enum(['percentage', 'fixed']).optional(),
        defaultCommissionValue: z.number().min(0).optional(),
        serviceCategoryIds: z.array(z.string()).optional(),
      });
      const input = schema.parse(req.body);
      const admin = req.authUser!;
      const updated = await mutateStore((state) => {
        const pp = state.providerProfiles.find((p) => p.userId === req.params.providerUserId);
        if (!pp) throw new Error('Provider profile not found.');
        if (input.approvalStatus) {
          pp.approvalStatus = input.approvalStatus as ProviderApprovalStatus;
          pushNotification(state, {
            recipientUserId: pp.userId,
            recipientRole: 'provider',
            title: `Provider Status: ${input.approvalStatus.toUpperCase()}`,
            message:
              input.approvalStatus === 'approved'
                ? 'Congratulations! Your provider profile has been approved. Adrisah Solutions will notify you whenever jobs are assigned to you.'
                : `Your provider application status has been updated to: ${input.approvalStatus}.`,
            type: 'provider_status',
          });
        }
        if (input.defaultCommissionType) pp.defaultCommissionType = input.defaultCommissionType;
        if (input.defaultCommissionValue !== undefined) pp.defaultCommissionValue = input.defaultCommissionValue;
        if (input.serviceCategoryIds) pp.serviceCategoryIds = input.serviceCategoryIds;
        pp.updatedAt = new Date().toISOString();
        logAdminActivity(state, admin, 'UPDATE_PROVIDER', 'provider', pp.userId, `Updated ${pp.businessName} (${pp.approvalStatus})`);
        return pp;
      });
      res.json({ provider: updated });
    } catch (error) {
      res.status(400).json({ error: formatError(error, 'Could not update provider.') });
    }
  });

  // Customer management (suspend / restore)
  app.patch('/api/admin/customers/:customerUserId', requireRole('admin'), async (req: AuthedRequest, res) => {
    try {
      const schema = z.object({ status: z.enum(['active', 'suspended']) });
      const { status } = schema.parse(req.body);
      const admin = req.authUser!;
      const updated = await mutateStore((state) => {
        const u = state.users.find((x) => x.id === req.params.customerUserId && x.role === 'customer');
        if (!u) throw new Error('Customer not found.');
        u.status = status;
        logAdminActivity(state, admin, 'UPDATE_CUSTOMER_STATUS', 'user', u.id, `${u.email} set to ${status}`);
        return sanitizeUser(u);
      });
      res.json({ customer: updated });
    } catch (error) {
      res.status(400).json({ error: formatError(error, 'Could not update customer.') });
    }
  });

  // Service category CRUD
  app.post('/api/admin/categories', requireRole('admin'), async (req: AuthedRequest, res) => {
    try {
      const schema = z.object({
        id: z.string().optional(),
        code: z.string().trim().min(1).max(4),
        name: z.string().trim().min(2).max(120),
        description: z.string().trim().min(5).max(500),
        visible: z.boolean().default(true),
        featured: z.boolean().default(false),
        visualTheme: z.enum(['photo', 'security', 'creative']).default('creative'),
        imageUrl: z.string().trim().max(400).optional().default(''),
      });
      const input = schema.parse(req.body);
      const admin = req.authUser!;
      const saved = await mutateStore((state) => {
        const slug = input.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        if (input.id) {
          const existing = state.serviceCategories.find((c) => c.id === input.id);
          if (!existing) throw new Error('Category not found.');
          Object.assign(existing, input, { slug });
          logAdminActivity(state, admin, 'EDIT_CATEGORY', 'service_category', existing.id, `Updated category ${existing.name}`);
          return existing;
        }
        const created = {
          id: generateId('cat'),
          code: input.code,
          name: input.name,
          slug,
          description: input.description,
          imageUrl: input.imageUrl,
          visualTheme: input.visualTheme,
          visible: input.visible,
          featured: input.featured,
          sortOrder: state.serviceCategories.length + 1,
        };
        state.serviceCategories.push(created);
        logAdminActivity(state, admin, 'CREATE_CATEGORY', 'service_category', created.id, `Created category ${created.name}`);
        return created;
      });
      res.json({ category: saved });
    } catch (error) {
      res.status(400).json({ error: formatError(error, 'Could not save category.') });
    }
  });

  app.delete('/api/admin/categories/:id', requireRole('admin'), async (req: AuthedRequest, res) => {
    const admin = req.authUser!;
    await mutateStore((state) => {
      state.serviceCategories = state.serviceCategories.filter((c) => c.id !== req.params.id);
      state.services = state.services.filter((s) => s.categoryId !== req.params.id);
      logAdminActivity(state, admin, 'DELETE_CATEGORY', 'service_category', req.params.id, 'Deleted category and associated services');
    });
    res.json({ ok: true });
  });

  // Service CRUD
  app.post('/api/admin/services', requireRole('admin'), async (req: AuthedRequest, res) => {
    try {
      const schema = z.object({
        id: z.string().optional(),
        categoryId: z.string().min(1),
        title: z.string().trim().min(2).max(120),
        shortSummary: z.string().trim().min(5).max(300),
        description: z.string().trim().min(10).max(2000),
        locations: z.array(z.string()).default(['Lusaka', 'Kitwe', 'Ndola']),
        benefits: z.array(z.string()).default([]),
        expectations: z.array(z.string()).default([]),
        visible: z.boolean().default(true),
        featured: z.boolean().default(false),
        imageUrl: z.string().trim().max(400).optional().default(''),
      });
      const input = schema.parse(req.body);
      const admin = req.authUser!;
      const saved = await mutateStore((state) => {
        const slug = input.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        if (input.id) {
          const existing = state.services.find((s) => s.id === input.id);
          if (!existing) throw new Error('Service not found.');
          Object.assign(existing, input, { slug });
          logAdminActivity(state, admin, 'EDIT_SERVICE', 'service', existing.id, `Updated service ${existing.title}`);
          return existing;
        }
        const created = {
          id: generateId('srv'),
          categoryId: input.categoryId,
          slug,
          title: input.title,
          shortSummary: input.shortSummary,
          description: input.description,
          imageUrl: input.imageUrl,
          benefits: input.benefits.length ? input.benefits : ['Vetted independent specialists', 'Coordinated by Adrisah Solutions'],
          expectations: input.expectations.length ? input.expectations : ['Request review & matching', 'Clear quotation before start', 'Completion confirmation'],
          locations: input.locations,
          faqs: [],
          visible: input.visible,
          featured: input.featured,
          sortOrder: state.services.filter((s) => s.categoryId === input.categoryId).length + 1,
        };
        state.services.push(created);
        logAdminActivity(state, admin, 'CREATE_SERVICE', 'service', created.id, `Created service ${created.title}`);
        return created;
      });
      res.json({ service: saved });
    } catch (error) {
      res.status(400).json({ error: formatError(error, 'Could not save service.') });
    }
  });

  app.delete('/api/admin/services/:id', requireRole('admin'), async (req: AuthedRequest, res) => {
    const admin = req.authUser!;
    await mutateStore((state) => {
      state.services = state.services.filter((s) => s.id !== req.params.id);
      logAdminActivity(state, admin, 'DELETE_SERVICE', 'service', req.params.id, 'Deleted service');
    });
    res.json({ ok: true });
  });

  // Knowledge base CRUD
  app.post('/api/admin/knowledge', requireRole('admin'), async (req: AuthedRequest, res) => {
    try {
      const schema = z.object({
        id: z.string().optional(),
        topic: z.string().trim().min(2).max(80),
        title: z.string().trim().min(2).max(160),
        content: z.string().trim().min(10).max(4000),
        active: z.boolean().default(true),
      });
      const input = schema.parse(req.body);
      const admin = req.authUser!;
      const saved = await mutateStore((state) => {
        const now = new Date().toISOString();
        if (input.id) {
          const existing = state.chatbotKnowledge.find((k) => k.id === input.id);
          if (!existing) throw new Error('Knowledge entry not found.');
          Object.assign(existing, input, { updatedAt: now });
          logAdminActivity(state, admin, 'EDIT_KB', 'chatbot_knowledge', existing.id, `Updated KB: ${existing.title}`);
          return existing;
        }
        const created = { id: generateId('kb'), ...input, updatedAt: now };
        state.chatbotKnowledge.unshift(created);
        logAdminActivity(state, admin, 'CREATE_KB', 'chatbot_knowledge', created.id, `Added KB: ${created.title}`);
        return created;
      });
      res.json({ entry: saved });
    } catch (error) {
      res.status(400).json({ error: formatError(error, 'Could not save knowledge entry.') });
    }
  });

  // Contact settings update
  app.patch('/api/admin/settings', requireRole('admin'), async (req: AuthedRequest, res) => {
    try {
      const schema = z.object({
        contactPhones: z.array(z.string().trim()).min(1).max(4).optional(),
        contactEmail: z.string().trim().email().optional(),
        whatsappNumber: z.string().trim().max(40).optional(),
        officeAddress: z.string().trim().max(240).optional(),
        businessHours: z.string().trim().max(160).optional(),
        socialLinks: z
          .object({
            facebook: z.string().trim().max(300),
            instagram: z.string().trim().max(300),
            linkedin: z.string().trim().max(300),
          })
          .optional(),
      });
      const input = schema.parse(req.body);
      const admin = req.authUser!;
      const settings = await mutateStore((state) => {
        Object.assign(state.siteSettings, input);
        logAdminActivity(state, admin, 'UPDATE_SETTINGS', 'site_settings', 'global', 'Updated official contact information.');
        return state.siteSettings;
      });
      res.json({ siteSettings: settings });
    } catch (error) {
      res.status(400).json({ error: formatError(error, 'Could not update site settings.') });
    }
  });

  app.patch('/api/admin/enquiries/:id', requireRole('admin'), async (req: AuthedRequest, res) => {
    try {
      const schema = z.object({
        status: z.enum(['new', 'replied', 'closed']),
        adminReply: z.string().trim().max(2000).optional(),
      });
      const input = schema.parse(req.body);
      await mutateStore((state) => {
        const enq = state.contactEnquiries.find((e) => e.id === req.params.id);
        if (!enq) throw new Error('Enquiry not found.');
        enq.status = input.status;
        if (input.adminReply !== undefined) enq.adminReply = input.adminReply;
      });
      res.json({ ok: true });
    } catch (error) {
      res.status(400).json({ error: formatError(error, 'Could not update enquiry.') });
    }
  });

  // Serve favicon.ico cleanly so browsers never log a 404
  app.get('/favicon.ico', (_req, res) => {
    const prodIcon = path.resolve(process.cwd(), 'dist', 'favicon.svg');
    const devIcon = path.resolve(process.cwd(), 'public', 'favicon.svg');
    const iconPath = fs.existsSync(prodIcon) ? prodIcon : devIcon;
    if (fs.existsSync(iconPath)) {
      res.type('image/svg+xml').sendFile(iconPath);
      return;
    }
    res.status(204).end();
  });

  // Ensure unknown API routes always return JSON 404 in both dev and production
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  // Mount Vite middleware in dev, static build in prod
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(
      express.static(distDir, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('index.html')) {
            // Never cache index.html so browsers always load current hashed CSS/JS filenames
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
          } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Adrisah Solutions server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
