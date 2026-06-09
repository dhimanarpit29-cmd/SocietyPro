// ─── Society Settings ─────────────────────────────────────────

export interface SocietySettings {
  societyName: string;
  tagline?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  contactEmail?: string;
  contactPhone?: string;
  registrationNo?: string;
  establishedYear?: number;
  logoUrl?: string;
  websiteUrl?: string;
  updatedAt: string;
  updatedByName?: string;
}

// ─── Core Entity Types ────────────────────────────────────────

export interface Phase {
  phaseId: number;
  phaseName: string;
  phaseCode: string;
  buildingCount: number;
}

export interface Building {
  buildingId: number;
  buildingCode: string;
  buildingName: string;
  phaseId: number;
  phaseName: string;
  totalFloors: number;
  isActive: boolean;
  totalFlats: number;
  occupiedFlats: number;
  facingDirection?: string;  // North | South | East | West
}

export interface FlatType {
  flatTypeId: number;
  typeName: string;
}

export interface MaintenanceRate {
  rateId: number;
  flatTypeId: number;
  flatTypeName: string;
  areaSqFt: number;
  monthlyAmount: number;
  isActive: boolean;
}

export interface Floor {
  floorId: number;
  floorNumber: number;
  floorLabel: string;
  buildingId: number;
  flatCount: number;
}

export interface Flat {
  flatId: number;
  flatCode: string;
  flatNumber: string;
  floorId: number;
  buildingId: number;
  buildingCode: string;
  flatType: string;
  flatTypeId: number;
  areaSqFt?: number;             // from MaintenanceRateConfigs join
  occupancyStatus: 'Vacant' | 'Occupied' | 'UnderMaintenance';
  maintenanceAmountMonthly: number;  // from MaintenanceRateConfigs join
  sortOrder: number;
  isRefugeArea: boolean;
}

export interface Resident {
  residentId: number;
  userId?: number;
  fullName: string;
  phoneNumber?: string;
  email?: string;
  flatCode: string;
  buildingCode: string;
  residentType: 'Owner' | 'Tenant';
  moveInDate: string;
  moveOutDate?: string;
  isCurrentResident: boolean;
  familyMembers: number;
  countryCode: string;
  secondaryPhone?: string;
  whatsAppNumber?: string;
  isNRI: boolean;
  nationality: string;
  profession?: string;
  emergencyContact?: string;
  emergencyPhone?: string;
}

export interface ResidentDetail extends Resident {
  flatId: number;
  secondaryCountryCode: string;
  whatsAppCountryCode: string;
  dateOfBirth?: string;
  aadhaarNumber?: string;
  panNumber?: string;
  permanentAddress?: string;
  moveOutReason?: string;
  leaseStartDate?: string;
  leaseEndDate?: string;
  monthlyRent?: number;
  securityDeposit?: number;
  ownerName?: string;
  ownerPhone?: string;
  ownerCountryCode: string;
  ownerEmail?: string;
  ownerAadhaar?: string;
  ownerPan?: string;
  notes?: string;
  vehicles: Vehicle[];
  documents: ResidentDocument[];
}

export interface ResidentDocument {
  documentId: number;
  documentType: string;
  documentName: string;
  filePath?: string;
  fileSize?: number;
  notes?: string;
  uploadedAt: string;
  isActive: boolean;
}

export interface Vehicle {
  vehicleId: number;
  registrationNo: string;
  vehicleType: string;
  make?: string;
  model?: string;
  color?: string;
}

// ─── Financial ───────────────────────────────────────────────

export interface Bill {
  billId: number;
  flatCode: string;
  billMonth: string;
  amount: number;
  penaltyAmount: number;
  totalAmount: number;
  dueDate: string;
  billStatus: 'Pending' | 'Paid' | 'Overdue' | 'Waived';
}

export interface Payment {
  paymentId: number;
  flatCode: string;
  billMonth: string;
  amountPaid: number;
  paymentMode: string;
  transactionRef?: string;
  paidAt: string;
  receiptNumber: string;
}

export interface FinancialSummary {
  totalBilled: number;
  totalCollected: number;
  totalPending: number;
  totalOverdue: number;
  overdueCount: number;
}

export interface Expense {
  expenseId: number;
  category: string;
  description: string;
  amount: number;
  expenseDate: string;
  vendorName?: string;
}

// ─── Complaints ──────────────────────────────────────────────

export interface Complaint {
  complaintId: number;
  ticketNumber: string;
  title: string;
  categoryName: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  status: 'Open' | 'InProgress' | 'Resolved' | 'Closed' | 'Cancelled';
  raisedBy: string;
  flatCode?: string;
  raisedAt: string;
  dueAt?: string;
  assignedTo?: string;
}

export interface ComplaintComment {
  commentId: number;
  userName: string;
  comment: string;
  createdAt: string;
}

// ─── Visitors ────────────────────────────────────────────────

export interface VisitorLog {
  logId: number;
  visitorName: string;
  phoneNumber?: string;
  flatCode: string;
  purpose: string;
  visitorType: string;
  entryTime: string;
  exitTime?: string;
  isInsidePremise: boolean;
  vehicleNumber?: string;
}

export interface VisitorPass {
  passId: number;
  visitorName: string;
  flatCode: string;
  passCode: string;
  validFrom: string;
  validTo: string;
  isUsed: boolean;
}

// ─── Notices ─────────────────────────────────────────────────

export interface Notice {
  noticeId: number;
  title: string;
  content: string;
  category: string;
  targetScope: string;
  createdAt: string;
  createdBy: string;
  isActive: boolean;
}

// ─── Amenities ───────────────────────────────────────────────

export interface Amenity {
  amenityId: number;
  name: string;
  amenityType: string;
  bookingFeePerSlot: number;
  slotDurationMinutes: number;
  isActive: boolean;
  buildingId?: number;
}

export interface Booking {
  bookingId: number;
  amenityName: string;
  flatCode: string;
  bookingDate: string;
  slotStart: string;
  slotEnd: string;
  status: string;
  amountCharged: number;
}

// ─── Staff & Vendor ──────────────────────────────────────────

export interface Staff {
  staffId: number;
  fullName: string;
  phoneNumber: string;
  staffRole: string;
  buildingCode?: string;
  isActive: boolean;
  joiningDate: string;
}

export interface Vendor {
  vendorId: number;
  vendorName: string;
  serviceType: string;
  contactPerson?: string;
  phoneNumber?: string;
  isActive: boolean;
  contractEnd?: string;
}

export interface WorkOrder {
  workOrderId: number;
  title: string;
  status: string;
  vendorName?: string;
  staffName?: string;
  scheduledDate?: string;
  estimatedCost?: number;
  actualCost?: number;
}

// ─── Meetings & Polls ────────────────────────────────────────

export interface Meeting {
  meetingId: number;
  title: string;
  meetingType: string;
  scheduledAt: string;
  venue: string;
  status: string;
  agendaCount: number;
}

export interface PollOptionResult {
  optionId: number;
  optionText: string;
  voteCount: number;
  percentage: number;
}

export interface Poll {
  pollId: number;
  question: string;
  status: string;
  openAt: string;
  closeAt: string;
  totalVotes: number;
  options: PollOptionResult[];
}

// ─── Document ────────────────────────────────────────────────

export interface Document {
  documentId: number;
  title: string;
  fileName: string;
  categoryName: string;
  targetScope: string;
  fileSizeBytes?: number;
  uploadedAt: string;
  uploadedBy: string;
}

// ─── Dashboard ───────────────────────────────────────────────

export interface DashboardSummary {
  totalFlats: number;
  occupiedFlats: number;
  vacantFlats: number;
  collectedThisMonth: number;
  pendingThisMonth: number;
  openComplaints: number;
  visitorsToday: number;
  activeNotices: number;
  staffPresentToday: number;
}

// ─── Auth ────────────────────────────────────────────────────

export interface User {
  userId: number;
  fullName: string;
  email?: string;
  phoneNumber: string;
  roleName: string;
  roleId: number;
  isActive: boolean;
  phaseId?: number;
  phaseName?: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
  permissions: string[];
}

// ─── Admin / RBAC ─────────────────────────────────────────────

export interface AppMenu {
  menuId: number;
  menuKey: string;
  menuName: string;
  icon?: string;
  menuPath: string;
  sortOrder: number;
  isActive: boolean;
}

export interface RolePermissions {
  roleId: number;
  roleName: string;
  allowedMenuIds: number[];
}

export interface AdminUser extends User {}

// ─── Pagination ──────────────────────────────────────────────

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
}
