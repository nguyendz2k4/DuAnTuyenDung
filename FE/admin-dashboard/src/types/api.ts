// =============================================
// API Response Types — Shared across services
// =============================================

// ── Auth ──
export interface LoginResponse {
  token: string;
  user: {
    id: number;
    userId?: number;
    fullName: string;
    email: string;
    userName: string;
    avatar?: string;
    role: string;
    employerApprovalStatus?: string;
    isProfileCompleted?: boolean;
  };
}

// ── User Management ──
export interface UserListItem {
  user_id: number;
  username: string;
  email: string;
  role: "job_seeker" | "employer" | "admin";
  status: number;
  created_at: string;
  employer_id?: number | null;
  company_name?: string | null;
  employer_approval_status?: string | null;
}

export interface UserDetailInfo {
  user_id: number;
  username: string;
  email: string;
  role: string;
  status: number;
  created_at: string;
  full_name?: string;
  date_of_birth?: string;
  gender?: string;
  phone?: string;
  address?: string;
  bio?: string;
  education_level?: string;
  experience_years?: number;
  skills?: string;
  company_name?: string;
  company_website?: string;
  company_address?: string;
  company_phone?: string;
  company_description?: string;
  employer_approval_status?: string;
}

// ── Pending Employer Approval ──
export interface PendingEmployerItem {
  employerId: number;
  userId: number;
  companyName: string | null;
  fullName: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  position?: string | null;
  description: string | null;
  approvalStatus: string;
  createdAt?: string | null;
}

// ── Job Post ──
export interface JobCategory {
  category_id: number;
  name: string;
  description: string;
}

export interface JobPostPayload {
  employerId: number;
  title: string;
  requirements: string;
  location: string;
  salaryRange: string;
  quantity: number;
  categoryId: number;
  education: string;
  level: string;
  workForm: string;
  description: string;
  isFeatured: boolean;
  imageFile?: File;
}

export interface JobPostItem {
  jobId: number;
  title: string;
  status?: string | null;
  isApproved?: number | null;
  deadline?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  location?: string | null;
  province?: string | null;
  salaryRange?: string | null;
  level?: string | null;
  experience?: string | null;
  education?: string | null;
  quantity?: number | null;
  workForm?: string | null;
  jobType?: string | null;
  description?: string | null;
  requirements?: string | null;
  benefits?: string | null;
  requiredSkills?: string | null;
  tags?: string | null;
  viewCount?: number | null;
  employerId?: number | null;
  companyName?: string | null;
  employerUserId?: number | null;
  categoryName?: string | null;
}

// ── Applications ──
export interface ApplicationItem {
  application_id: number;
  full_name: string;
  email: string;
  phone: string;
  location: string;
  job_title: string;
  status: "pending" | "approved" | "rejected" | "responded";
  applied_at: string;
  cover_letter?: string;
  cv_path?: string;
  seeker_id?: number;
}

// ── Notifications ──
export interface NotificationItem {
  notification_id: number;
  title: string;
  content: string;
  type:
    | "new_application"
    | "new_message"
    | "application_status"
    | "employer_registration"
    | "emp_register"
    | "employer_approved"
    | "employer_rejected"
    | "job_violation"
    | "job_warning"
    | "job_restored"
    | string;
  is_read: number;
  created_at: string;
  related_id?: number | null;
}

export interface NotificationResponse {
  success: boolean;
  data: NotificationItem[];
  unread_count: number;
}

// ── Messages ──
export interface MessageItem {
  sender_id: number;
  receiver_id: number;
  content: string;
  created_at: string;
}

// ── Packages ──
export interface PackageItem {
  package_id: number;
  name: string;
  description: string;
  price: string;
  duration_days: number;
  features: string; // JSON string
}

export interface CurrentSubscriptionInfo {
  packageId: number;
  packageName?: string | null;
  price?: number;
  durationDays?: number;
  startDate?: string | null;
  endDate?: string | null;
  remainingDays?: number;
  status?: string | null;
  isPaid?: boolean;
  maxJobPosts?: number;
  usedJobPosts?: number;
  remainingJobPosts?: number;
  transactionId?: number | null;
}

export interface PendingSubscriptionInfo {
  orderCode?: string | null;
  expiresAt?: string | null;
  transactionId: number;
  packageId: number;
  packageName?: string | null;
  amount: number;
  durationDays?: number;
  createdAt?: string | null;
  status?: string | null;
}

export interface MySubscriptionData {
  currentPackage: CurrentSubscriptionInfo;
  pendingPackage?: PendingSubscriptionInfo | null;
  pendingPackages?: PendingSubscriptionInfo[];
  history?: PendingSubscriptionInfo[];
}

// ── Dashboard Stats ──
export interface DashboardStats {
  totalUsers: number;
  totalJobPosts: number;
  totalApplications: number;
  totalEmployers: number;
  userGrowthPercent?: number;
  jobGrowthPercent?: number;
}

// ── User & Employer Profile ──
export interface UserProfile {
  fullName: string | null;
  avatar: string | null;
  accountType: string | null;
  status: number | null;
  phone: string | null;
  address: string | null;
  position?: string | null;
  companyName: string | null;
  companyWebsite: string | null;
  companySize: string | null;
  nameIndustry: string | null;
  mainIndustry?: string | null;
  businessSectors?: string | null;
  vision?: string | null;
  mission?: string | null;
  foundedYear?: number | null;
  averageAge?: string | null;
  companyAddress: string | null;
  companyPhone: string | null;
  mapEmbedUrl?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  companyBenefits?: string | null;
  companyImages?: string | null;
  logo: string | null;
  description: string | null;
  approvalStatus?: string | null;
  isProfileCompleted?: boolean;
}

export interface EmployerProfileData {
  employerId?: number;
  companyName: string | null;
  position?: string | null;
  address?: string | null;
  companyWebsite: string | null;
  companyAddress: string | null;
  companyPhone: string | null;
  description: string | null;
  companySize: string | null;
  vision: string | null;
  mission: string | null;
  foundedYear: number | null;
  averageAge: string | null;
  mainIndustry: string | null;
  businessSectors: string | null;
  mapEmbedUrl: string | null;
  latitude: number | null;
  longitude: number | null;
  companyBenefits: string | null;
  companyImages: string | null;
  logo: string | null;
  approvalStatus?: string | null;
  isProfileCompleted: boolean;
  postCount?: number;
  applicationCount?: number;
  freePostLimit?: number;
  maxJobPosts?: number;
  remainingJobPosts?: number;
  currentPackageName?: string | null;
  currentPackage?: CurrentSubscriptionInfo | string | null;
  pendingPackage?: PendingSubscriptionInfo | null;
}

// ── Generic API Response ──
export interface ApiResponse<T = unknown> {
  success: boolean;
  data: T;
  message?: string;
}
