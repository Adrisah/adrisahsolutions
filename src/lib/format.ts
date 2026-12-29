export function formatZmw(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `K${safe.toLocaleString('en-ZM', {
    minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDate(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-ZM', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-ZM', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function sanitizeExternalUrl(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function whatsappHref(rawNumber: string, message?: string): string {
  const digits = rawNumber.replace(/[^\d]/g, '');
  const base = digits.length >= 9 ? `https://wa.me/${digits}` : 'https://wa.me/';
  if (!message) return base;
  return `${base}?text=${encodeURIComponent(message)}`;
}

export function readFileAsUploadPayload(file: File): Promise<{
  originalName: string;
  mimeType: string;
  base64Data: string;
}> {
  return new Promise((resolve, reject) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (!allowed.includes(file.type)) {
      reject(new Error('Only JPG, PNG, WebP images or PDF files are allowed.'));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      reject(new Error(`${file.name} exceeds the 5 MB limit.`));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      resolve({
        originalName: file.name,
        mimeType: file.type,
        base64Data: String(reader.result || ''),
      });
    };
    reader.onerror = () => reject(new Error(`Could not read ${file.name}.`));
    reader.readAsDataURL(file);
  });
}

export function requestStatusClass(status: string): string {
  switch (status) {
    case 'COMPLETED':
    case 'PAID':
    case 'VERIFIED':
    case 'approved':
      return 'text-emerald-800 bg-emerald-50 border-emerald-200';
    case 'IN PROGRESS':
    case 'PROVIDER ASSIGNED':
    case 'QUOTATION SENT':
    case 'PARTIAL':
      return 'text-brand-800 bg-brand-50 border-brand-100';
    case 'NEW REQUEST':
    case 'PENDING_VERIFICATION':
    case 'pending':
    case 'PENDING':
      return 'text-amber-800 bg-amber-50 border-amber-200';
    case 'CANCELLED':
    case 'REJECTED':
    case 'rejected':
    case 'suspended':
      return 'text-red-800 bg-red-50 border-red-200';
    default:
      return 'text-slate-700 bg-slate-100 border-slate-200';
  }
}
