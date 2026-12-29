export type UserRole = 'customer' | 'provider' | 'admin';

export type RequestStatus =
  | 'NEW REQUEST'
  | 'UNDER REVIEW'
  | 'PROVIDER ASSIGNED'
  | 'QUOTATION SENT'
  | 'IN PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED';

export type ProviderApprovalStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export type CommissionType = 'percentage' | 'fixed';

export type CommissionStatus = 'PENDING' | 'PARTIAL' | 'PAID' | 'WAIVED';

export type PaymentMethod = 'Mobile Money' | 'Bank Transfer' | 'Cash' | 'Other';

export type PaymentVerificationStatus = 'PENDING_VERIFICATION' | 'VERIFIED' | 'REJECTED';

export interface PublicUser {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  role: UserRole;
  status: 'active' | 'suspended';
  emailVerified: boolean;
  isDemo?: boolean;
  createdAt: string;
}

export interface StoredUser extends PublicUser {
  passwordHash: string;
  passwordSalt: string;
}

export interface CustomerProfile {
  userId: string;
  defaultLocation: string;
  preferredContact: string;
  notes: string;
  createdAt: string;
}

export interface UploadedDocument {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
}

export interface ProviderProfile {
  userId: string;
  businessName: string;
  contactPerson: string;
  businessType: string;
  serviceCategoryIds: string[];
  servicesOffered: string[];
  location: string;
  coverageAreas: string[];
  description: string;
  qualifications: string;
  nrcOrRegNumber: string;
  approvalStatus: ProviderApprovalStatus;
  logoUrl: string;
  documents: UploadedDocument[];
  defaultCommissionType: CommissionType;
  defaultCommissionValue: number;
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceFAQ {
  question: string;
  answer: string;
}

export interface ServiceCategory {
  id: string;
  code: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  visualTheme: 'photo' | 'security' | 'creative';
  visible: boolean;
  featured: boolean;
  sortOrder: number;
}

export interface ServiceItem {
  id: string;
  categoryId: string;
  slug: string;
  title: string;
  shortSummary: string;
  description: string;
  imageUrl: string;
  benefits: string[];
  expectations: string[];
  locations: string[];
  faqs: ServiceFAQ[];
  visible: boolean;
  featured: boolean;
  sortOrder: number;
}

export interface ServiceRequest {
  id: string;
  referenceNumber: string;
  customerUserId: string;
  customerName: string;
  phone: string;
  email: string;
  categoryId: string;
  serviceId: string;
  location: string;
  preferredDate: string;
  preferredTime: string;
  description: string;
  attachments: UploadedDocument[];
  status: RequestStatus;
  internalNotes: string;
  releaseProviderToCustomer: boolean;
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProviderAssignment {
  id: string;
  requestId: string;
  providerUserId: string;
  assignedByAdminId: string;
  status: 'assigned' | 'accepted' | 'declined' | 'completed';
  providerNotes: string;
  assignedAt: string;
  respondedAt?: string;
}

export interface Quotation {
  id: string;
  requestId: string;
  amountZmw: number;
  scopeNotes: string;
  validUntil: string;
  status: 'draft' | 'issued' | 'accepted' | 'declined';
  createdByAdminId: string;
  createdAt: string;
}

export interface JobRecord {
  id: string;
  requestId: string;
  providerUserId: string;
  agreedJobValueZmw: number;
  completionNotes: string;
  completedAt: string;
  confirmedByAdminId: string;
  customerRatingSubmitted: boolean;
}

export interface CommissionSetting {
  id: string;
  scope: 'global' | 'category' | 'provider';
  categoryId?: string;
  providerUserId?: string;
  type: CommissionType;
  value: number;
  updatedAt: string;
}

export interface CommissionTransaction {
  id: string;
  requestId: string;
  jobRecordId?: string;
  providerUserId: string;
  serviceValueZmw: number;
  commissionType: CommissionType;
  commissionRateOrFixed: number;
  commissionDueZmw: number;
  providerShareZmw: number;
  amountPaidZmw: number;
  status: CommissionStatus;
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  id: string;
  commissionTransactionId: string;
  providerUserId: string;
  amountZmw: number;
  method: PaymentMethod;
  transactionReference: string;
  notes: string;
  verifiedStatus: PaymentVerificationStatus;
  recordedByUserId: string;
  verifiedByAdminId?: string;
  isDemo?: boolean;
  createdAt: string;
  verifiedAt?: string;
}

export interface AppNotification {
  id: string;
  recipientUserId: string;
  recipientRole: UserRole;
  title: string;
  message: string;
  type: string;
  relatedId?: string;
  read: boolean;
  createdAt: string;
}

export interface CustomerReview {
  id: string;
  requestId: string;
  customerUserId: string;
  customerName: string;
  providerUserId: string;
  serviceTitle: string;
  rating: number;
  comment: string;
  isDemo?: boolean;
  createdAt: string;
}

export interface ChatbotKnowledgeEntry {
  id: string;
  topic: string;
  title: string;
  content: string;
  active: boolean;
  updatedAt: string;
}

export interface AdminActivityLog {
  id: string;
  adminUserId: string;
  adminEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  createdAt: string;
}

export interface ContactEnquiry {
  id: string;
  name: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
  status: 'new' | 'replied' | 'closed';
  adminReply?: string;
  createdAt: string;
}

export interface SiteSettings {
  contactPhones: string[];
  contactEmail: string;
  whatsappNumber: string;
  officeAddress: string;
  businessHours: string;
  socialLinks: {
    facebook: string;
    instagram: string;
    linkedin: string;
  };
  companyIntro: string;
  missionStatement: string;
}

export interface DatabaseState {
  sequenceCounter: number;
  users: StoredUser[];
  customerProfiles: CustomerProfile[];
  providerProfiles: ProviderProfile[];
  serviceCategories: ServiceCategory[];
  services: ServiceItem[];
  serviceRequests: ServiceRequest[];
  providerAssignments: ProviderAssignment[];
  quotations: Quotation[];
  jobRecords: JobRecord[];
  commissionSettings: CommissionSetting[];
  commissionTransactions: CommissionTransaction[];
  paymentRecords: PaymentRecord[];
  notifications: AppNotification[];
  customerReviews: CustomerReview[];
  chatbotKnowledge: ChatbotKnowledgeEntry[];
  adminActivityLogs: AdminActivityLog[];
  contactEnquiries: ContactEnquiry[];
  siteSettings: SiteSettings;
}

export interface EnrichedServiceRequest extends ServiceRequest {
  serviceTitle: string;
  categoryName: string;
  quotation?: Quotation;
  assignment?: ProviderAssignment & {
    providerBusinessName?: string;
    providerContactPerson?: string;
    providerPhone?: string;
    providerEmail?: string;
    providerLocation?: string;
  };
  jobRecord?: JobRecord;
  commission?: CommissionTransaction;
}

export interface AdminOverviewStats {
  totalCustomers: number;
  totalProviders: number;
  pendingProviders: number;
  approvedProviders: number;
  totalRequests: number;
  newRequests: number;
  underReviewRequests: number;
  assignedJobs: number;
  inProgressJobs: number;
  completedJobs: number;
  cancelledJobs: number;
  totalCommissionEarned: number;
  collectedCommissions: number;
  outstandingCommissions: number;
  pendingVerificationPayments: number;
}
