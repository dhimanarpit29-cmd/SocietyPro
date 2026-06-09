import api from './client';
import type {
  LoginResponse, DashboardSummary, Phase, Building, Floor, Flat, FlatType, MaintenanceRate, PagedResult,
  Resident, Bill, Payment, FinancialSummary, Expense,
  Complaint, ComplaintComment, VisitorLog, VisitorPass,
  Notice, Amenity, Booking, Staff, Vendor, WorkOrder,
  Meeting, Poll, Document, SocietySettings,
  User, AppMenu, RolePermissions
} from '../types';

// ─── Society Settings ─────────────────────────────────────────
export const settings = {
  get:    () => api.get<SocietySettings>('/settings').then(r => r.data),
  update: (data: Partial<SocietySettings>) => api.put<SocietySettings>('/settings', data).then(r => r.data),
};

// ─── Auth ─────────────────────────────────────────────────────
export const auth = {
  login: (phone: string, password: string) =>
    api.post<LoginResponse>('/auth/login', { phoneNumber: phone, password }).then(r => r.data),
  me: () => api.get<User>('/auth/me').then(r => r.data),
};

// ─── Admin ────────────────────────────────────────────────────
export const adminApi = {
  getUsers:    () => api.get<User[]>('/admin/users').then(r => r.data),
  getUser:     (id: number) => api.get<User>(`/admin/users/${id}`).then(r => r.data),
  createUser:  (data: unknown) => api.post<User>('/admin/users', data).then(r => r.data),
  updateUser:  (id: number, data: unknown) => api.put<User>(`/admin/users/${id}`, data).then(r => r.data),
  deleteUser:  (id: number) => api.delete(`/admin/users/${id}`),
  getMenus:    () => api.get<AppMenu[]>('/admin/menus').then(r => r.data),
  getAllRolePermissions: () => api.get<RolePermissions[]>('/admin/role-permissions').then(r => r.data),
  getRolePermissions: (roleId: number) => api.get<RolePermissions>(`/admin/role-permissions/${roleId}`).then(r => r.data),
  updateRolePermissions: (roleId: number, menuIds: number[]) =>
    api.put<RolePermissions>('/admin/role-permissions', { roleId, menuIds }).then(r => r.data),
  getPhases: () => api.get<Phase[]>('/admin/phases').then(r => r.data),
  getRoles:  () => api.get<{ item1: number; item2: string }[]>('/admin/roles').then(r => r.data),
};

// ─── Dashboard ────────────────────────────────────────────────
export const dashboard = {
  getSummary: () => api.get<DashboardSummary>('/dashboard/summary').then(r => r.data),
};

// ─── Property ─────────────────────────────────────────────────
export const property = {
  getPhases:    () => api.get<Phase[]>('/property/phases').then(r => r.data),
  createPhase:  (data: { phaseName: string; phaseCode: string }) =>
    api.post<Phase>('/property/phases', data).then(r => r.data),
  updatePhase:  (phaseId: number, data: { phaseName: string; phaseCode: string }) =>
    api.put<Phase>(`/property/phases/${phaseId}`, data).then(r => r.data),
  getBuildings: (phaseId?: number) => api.get<Building[]>('/property/buildings', { params: { phaseId } }).then(r => r.data),
  createBuilding: (data: { phaseId: number; buildingCode: string; buildingName: string; totalFloors: number }) =>
    api.post<Building>('/property/buildings', data).then(r => r.data),
  updateBuilding: (buildingId: number, data: { facingDirection?: string; buildingCode?: string; buildingName?: string; totalFloors?: number; isActive?: boolean }) =>
    api.put<Building>(`/property/buildings/${buildingId}`, data).then(r => r.data),
  getFloors:    (buildingId: number) => api.get<Floor[]>(`/property/buildings/${buildingId}/floors`).then(r => r.data),
  addFloor:     (data: { buildingId: number; floorNumber: number; floorLabel: string }) =>
    api.post<Floor>('/property/floors', data).then(r => r.data),
  deleteFloor:  (floorId: number) => api.delete(`/property/floors/${floorId}`),
  getFlatTypes: () => api.get<FlatType[]>('/property/flat-types').then(r => r.data),
  getFlats:     (params?: { buildingId?: number; floorId?: number; occupancyStatus?: string; page?: number; pageSize?: number }) =>
    api.get<PagedResult<Flat>>('/property/flats', { params }).then(r => r.data),
  getFlat:      (flatId: number) => api.get<Flat>(`/property/flats/${flatId}`).then(r => r.data),
  addFlat:      (data: { floorId: number; flatTypeId: number; flatNumber: string }) =>
    api.post<Flat>('/property/flats', data).then(r => r.data),
  updateFlat:   (flatId: number, data: { occupancyStatus: string; flatTypeId: number; isRefugeArea: boolean }) =>
    api.put<Flat>(`/property/flats/${flatId}`, data).then(r => r.data),
  deleteFlat:   (flatId: number) => api.delete(`/property/flats/${flatId}`),
  reorderFlats: (floorId: number, items: { flatId: number; sortOrder: number }[]) =>
    api.put<Flat[]>(`/property/floors/${floorId}/reorder`, items).then(r => r.data),
  getMaintenanceRates: () => api.get<MaintenanceRate[]>('/property/maintenance-rates').then(r => r.data),
  saveMaintenanceRate: (rateId: number | null, data: { flatTypeId: number; areaSqFt: number; monthlyAmount: number }) =>
    rateId
      ? api.put<MaintenanceRate>(`/property/maintenance-rates/${rateId}`, data).then(r => r.data)
      : api.post<MaintenanceRate>('/property/maintenance-rates', data).then(r => r.data),
  deleteMaintenanceRate: (rateId: number) => api.delete(`/property/maintenance-rates/${rateId}`),
};

// ─── Residents ────────────────────────────────────────────────
export const residents = {
  list:        (params?: { flatId?: number; buildingId?: number; phaseId?: number; residentType?: string; search?: string; includeHistory?: boolean; page?: number; pageSize?: number }) =>
    api.get<PagedResult<Resident>>('/residents', { params }).then(r => r.data),
  get:         (id: number) => api.get<import('../types').ResidentDetail>(`/residents/${id}`).then(r => r.data),
  create:      (data: unknown) => api.post<import('../types').ResidentDetail>('/residents', data).then(r => r.data),
  update:      (id: number, data: unknown) => api.put<import('../types').ResidentDetail>(`/residents/${id}`, data).then(r => r.data),
  moveOut:     (id: number, moveOutDate: string, reason?: string) =>
    api.post(`/residents/${id}/moveout`, null, { params: { moveOutDate, reason } }),
  getFlatHistory: (flatId: number) => api.get<Resident[]>(`/residents/flat/${flatId}/history`).then(r => r.data),
  getVehicles: (id: number) => api.get<import('../types').Vehicle[]>(`/residents/${id}/vehicles`).then(r => r.data),
  addVehicle:  (data: unknown) => api.post<import('../types').Vehicle>('/residents/vehicles', data).then(r => r.data),
  removeVehicle: (vehicleId: number) => api.delete(`/residents/vehicles/${vehicleId}`),
  getDocuments: (id: number) => api.get<import('../types').ResidentDocument[]>(`/residents/${id}/documents`).then(r => r.data),
  addDocument:  (id: number, data: { documentType: string; documentName: string; notes?: string }) =>
    api.post<import('../types').ResidentDocument>(`/residents/${id}/documents`, data).then(r => r.data),
  removeDocument: (documentId: number) => api.delete(`/residents/documents/${documentId}`),
};

// ─── Financial ────────────────────────────────────────────────
export const financial = {
  getBills:      (params?: object) => api.get<PagedResult<Bill>>('/financial/bills', { params }).then(r => r.data),
  generateBills: (data: unknown)   => api.post<Bill[]>('/financial/bills/generate', data).then(r => r.data),
  recordPayment: (data: unknown)   => api.post<Payment>('/financial/payments', data).then(r => r.data),
  getPayments:   (params?: object) => api.get<Payment[]>('/financial/payments', { params }).then(r => r.data),
  getSummary:    (params?: object) => api.get<FinancialSummary>('/financial/summary', { params }).then(r => r.data),
  getExpenses:   ()                => api.get<Expense[]>('/financial/expenses').then(r => r.data),
  addExpense:    (data: unknown)   => api.post<Expense>('/financial/expenses', data).then(r => r.data),
};

// ─── Complaints ───────────────────────────────────────────────
export const complaints = {
  list:        (params?: object) => api.get<PagedResult<Complaint>>('/complaints', { params }).then(r => r.data),
  get:         (id: number)      => api.get<Complaint>(`/complaints/${id}`).then(r => r.data),
  create:      (data: unknown)   => api.post<Complaint>('/complaints', data).then(r => r.data),
  update:      (id: number, data: unknown) => api.put<Complaint>(`/complaints/${id}`, data).then(r => r.data),
  getComments: (id: number)      => api.get<ComplaintComment[]>(`/complaints/${id}/comments`).then(r => r.data),
  addComment:  (id: number, comment: string) => api.post(`/complaints/${id}/comments`, { comment }),
};

// ─── Visitors ─────────────────────────────────────────────────
export const visitors = {
  getLogs:    (params?: object)     => api.get<PagedResult<VisitorLog>>('/visitors/logs', { params }).then(r => r.data),
  logEntry:   (data: unknown)       => api.post<VisitorLog>('/visitors/entry', data).then(r => r.data),
  logExit:    (logId: number)       => api.post(`/visitors/exit/${logId}`),
  createPass: (data: unknown)       => api.post<VisitorPass>('/visitors/passes', data).then(r => r.data),
  getPasses:  (residentId: number)  => api.get<VisitorPass[]>(`/visitors/passes/${residentId}`).then(r => r.data),
};

// ─── Notices ──────────────────────────────────────────────────
export const notices = {
  list:   (params?: object) => api.get<Notice[]>('/notices', { params }).then(r => r.data),
  create: (data: unknown)   => api.post<Notice>('/notices', data).then(r => r.data),
  delete: (id: number)      => api.delete(`/notices/${id}`),
};

// ─── Amenities ────────────────────────────────────────────────
export const amenities = {
  list:          (buildingId?: number) => api.get<Amenity[]>('/amenities', { params: { buildingId } }).then(r => r.data),
  getBookings:   (params?: object)     => api.get<Booking[]>('/amenities/bookings', { params }).then(r => r.data),
  createBooking: (data: unknown)       => api.post<Booking>('/amenities/bookings', data).then(r => r.data),
  cancelBooking: (id: number)          => api.post(`/amenities/bookings/${id}/cancel`),
};

// ─── Staff & Vendors ──────────────────────────────────────────
export const staffApi = {
  list:            (params?: object) => api.get<Staff[]>('/staff', { params }).then(r => r.data),
  create:          (data: unknown)   => api.post<Staff>('/staff', data).then(r => r.data),
  getAttendance:   (params?: object) => api.get('/staff/attendance', { params }).then(r => r.data),
  markAttendance:  (data: unknown)   => api.post('/staff/attendance', data),
  getVendors:      ()                => api.get<Vendor[]>('/staff/vendors').then(r => r.data),
  createVendor:    (data: unknown)   => api.post<Vendor>('/staff/vendors', data).then(r => r.data),
  getWorkOrders:   (status?: string) => api.get<WorkOrder[]>('/staff/workorders', { params: { status } }).then(r => r.data),
  createWorkOrder: (data: unknown)   => api.post<WorkOrder>('/staff/workorders', data).then(r => r.data),
  updateWorkOrder: (id: number, status: string, actualCost?: number) =>
    api.put(`/staff/workorders/${id}/status`, null, { params: { status, actualCost } }),
};

// ─── Meetings & Polls ─────────────────────────────────────────
export const meetings = {
  list:       ()              => api.get<Meeting[]>('/meetings').then(r => r.data),
  create:     (data: unknown) => api.post<Meeting>('/meetings', data).then(r => r.data),
  getPolls:   ()              => api.get<Poll[]>('/meetings/polls').then(r => r.data),
  createPoll: (data: unknown) => api.post<Poll>('/meetings/polls', data).then(r => r.data),
  castVote:   (data: unknown) => api.post<Poll>('/meetings/polls/vote', data).then(r => r.data),
};

// ─── Documents ────────────────────────────────────────────────
export const documents = {
  list:   (params?: object) => api.get<Document[]>('/documents', { params }).then(r => r.data),
  upload: (formData: FormData) => api.post<Document>('/documents/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }).then(r => r.data),
  delete: (id: number) => api.delete(`/documents/${id}`),
};
