namespace SocietyPro.API.DTOs;

// ─── Society Settings ─────────────────────────────────────────
public record SocietySettingsDto(
    string SocietyName, string? Tagline, string? Address, string? City,
    string? State, string? Pincode, string? ContactEmail, string? ContactPhone,
    string? RegistrationNo, int? EstablishedYear, string? LogoUrl, string? WebsiteUrl,
    DateTime UpdatedAt, string? UpdatedByName);

public record UpdateSocietySettingsRequest(
    string SocietyName, string? Tagline, string? Address, string? City,
    string? State, string? Pincode, string? ContactEmail, string? ContactPhone,
    string? RegistrationNo, int? EstablishedYear, string? LogoUrl, string? WebsiteUrl);

// ─── Auth ────────────────────────────────────────────────────
public record LoginRequest(string PhoneNumber, string Password);
public record LoginResponse(string AccessToken, string RefreshToken, UserDto User, List<string> Permissions);
public record RefreshTokenRequest(string RefreshToken);

// ─── User / Profile ──────────────────────────────────────────
public record UserDto(int UserId, string FullName, string? Email, string PhoneNumber, string RoleName, int RoleId, bool IsActive, int? PhaseId, string? PhaseName);
public record CreateUserRequest(string FullName, string? Email, string PhoneNumber, string Password, int RoleId, int? PhaseId);
public record UpdateUserRequest(string FullName, string? Email, string PhoneNumber, int RoleId, int? PhaseId, bool IsActive);

// ─── Menu / Permissions ──────────────────────────────────────
public record MenuDto(int MenuId, string MenuKey, string MenuName, string? Icon, string MenuPath, int SortOrder, bool IsActive);
public record RolePermissionsDto(int RoleId, string RoleName, List<int> AllowedMenuIds);
public record UpdateRolePermissionsRequest(int RoleId, List<int> MenuIds);

// ─── Property ────────────────────────────────────────────────
public record PhaseDto(int PhaseId, string PhaseName, string PhaseCode, int BuildingCount);
public record BuildingDto(int BuildingId, string BuildingCode, string BuildingName, int PhaseId, string PhaseName, int TotalFloors, bool IsActive, int TotalFlats, int OccupiedFlats, string? FacingDirection);
public record CreateBuildingRequest(int PhaseId, string BuildingCode, string BuildingName, int TotalFloors);
public record UpdateBuildingRequest(string? FacingDirection, string? BuildingCode, string? BuildingName, int? TotalFloors, bool? IsActive);
public record CreatePhaseRequest(string PhaseName, string PhaseCode);
public record UpdatePhaseRequest(string PhaseName, string PhaseCode);
public record FloorDto(int FloorId, int FloorNumber, string FloorLabel, int BuildingId, int FlatCount);
public record CreateFloorRequest(int BuildingId, int FloorNumber, string FloorLabel);
public record FlatDto(int FlatId, string FlatCode, string FlatNumber, int FloorId, int BuildingId, string BuildingCode, string FlatType, int FlatTypeId, decimal? AreaSqFt, string OccupancyStatus, decimal MaintenanceAmountMonthly, int SortOrder, bool IsRefugeArea);
public record FlatSummaryDto(int FlatId, string FlatCode, string OccupancyStatus, string FlatType);
public record UpdateFlatRequest(string OccupancyStatus, int FlatTypeId, bool IsRefugeArea);
public record CreateFlatRequest(int FloorId, int FlatTypeId, string FlatNumber);
public record FlatReorderItem(int FlatId, int SortOrder);
public record FlatTypeDto(int FlatTypeId, string TypeName);
public record MaintenanceRateDto(int RateId, int FlatTypeId, string FlatTypeName, decimal AreaSqFt, decimal MonthlyAmount, bool IsActive);
public record SaveMaintenanceRateRequest(int FlatTypeId, decimal AreaSqFt, decimal MonthlyAmount);

// ─── Resident ────────────────────────────────────────────────
public record ResidentDto(
    int ResidentId, int? UserId, string FullName, string? PhoneNumber, string? Email,
    string FlatCode, string BuildingCode, string ResidentType,
    DateTime MoveInDate, DateTime? MoveOutDate, bool IsCurrentResident, int FamilyMembers,
    string CountryCode, string? SecondaryPhone, string? WhatsAppNumber,
    bool IsNRI, string Nationality, string? Profession,
    string? EmergencyContact, string? EmergencyPhone);

public record ResidentDetailDto(
    int ResidentId, int? UserId, string FullName, string? Email, string? PhoneNumber,
    string FlatCode, string BuildingCode, int FlatId, string ResidentType,
    // Contact
    string CountryCode, string? SecondaryPhone, string SecondaryCountryCode,
    string? WhatsAppNumber, string WhatsAppCountryCode,
    // Personal
    DateOnly? DateOfBirth, string? AadhaarNumber, string? PanNumber,
    string? Profession, string? PermanentAddress, bool IsNRI, string Nationality,
    // Residency
    DateTime MoveInDate, DateTime? MoveOutDate, string? MoveOutReason,
    bool IsCurrentResident, int FamilyMembers,
    string? EmergencyContact, string? EmergencyPhone,
    // Tenancy
    DateTime? LeaseStartDate, DateTime? LeaseEndDate,
    decimal? MonthlyRent, decimal? SecurityDeposit,
    // Owner info
    string? OwnerName, string? OwnerPhone, string OwnerCountryCode,
    string? OwnerEmail, string? OwnerAadhaar, string? OwnerPan,
    string? Notes,
    List<VehicleDto> Vehicles,
    List<ResidentDocumentDto> Documents);

public record CreateResidentRequest(
    int FlatId, string FullName, string? Email, string? PhoneNumber, string ResidentType,
    string CountryCode, string? SecondaryPhone, string? SecondaryCountryCode,
    string? WhatsAppNumber, string? WhatsAppCountryCode,
    DateOnly? DateOfBirth, string? AadhaarNumber, string? PanNumber,
    string? Profession, string? PermanentAddress, bool IsNRI, string? Nationality,
    DateTime MoveInDate, int FamilyMembers,
    string? EmergencyContact, string? EmergencyPhone,
    DateTime? LeaseStartDate, DateTime? LeaseEndDate,
    decimal? MonthlyRent, decimal? SecurityDeposit,
    string? OwnerName, string? OwnerPhone, string? OwnerCountryCode,
    string? OwnerEmail, string? OwnerAadhaar, string? OwnerPan,
    string? Notes);

public record UpdateResidentRequest(
    string FullName, string? Email, string? PhoneNumber, string ResidentType,
    string CountryCode, string? SecondaryPhone, string? SecondaryCountryCode,
    string? WhatsAppNumber, string? WhatsAppCountryCode,
    DateOnly? DateOfBirth, string? AadhaarNumber, string? PanNumber,
    string? Profession, string? PermanentAddress, bool IsNRI, string? Nationality,
    DateTime MoveInDate, int FamilyMembers,
    string? EmergencyContact, string? EmergencyPhone,
    DateTime? LeaseStartDate, DateTime? LeaseEndDate,
    decimal? MonthlyRent, decimal? SecurityDeposit,
    string? OwnerName, string? OwnerPhone, string? OwnerCountryCode,
    string? OwnerEmail, string? OwnerAadhaar, string? OwnerPan,
    string? Notes);

public record ResidentDocumentDto(int DocumentId, string DocumentType, string DocumentName, string? FilePath, long? FileSize, string? Notes, DateTime UploadedAt, bool IsActive);
public record AddDocumentRequest(string DocumentType, string DocumentName, string? Notes);
public record VehicleDto(int VehicleId, string RegistrationNo, string VehicleType, string? Make, string? Model, string? Color);
public record AddVehicleRequest(int ResidentId, string RegistrationNo, string VehicleType, string? Make, string? Model, string? Color);

// ─── Financial ───────────────────────────────────────────────
public record BillDto(int BillId, string FlatCode, string BillMonth, decimal Amount, decimal PenaltyAmount, decimal TotalAmount, DateTime DueDate, string BillStatus);
public record GenerateBillsRequest(string BillMonth, int? BuildingId, int? PhaseId, decimal? OverrideAmount);
public record PaymentDto(int PaymentId, string FlatCode, string BillMonth, decimal AmountPaid, string PaymentMode, string? TransactionRef, DateTime PaidAt, string ReceiptNumber);
public record RecordPaymentRequest(int BillId, decimal AmountPaid, string PaymentMode, string? TransactionRef, string? Notes);
public record FinancialSummaryDto(decimal TotalBilled, decimal TotalCollected, decimal TotalPending, decimal TotalOverdue, int OverdueCount);
public record ExpenseDto(int ExpenseId, string Category, string Description, decimal Amount, DateTime ExpenseDate, string? VendorName);
public record CreateExpenseRequest(string Category, string Description, decimal Amount, DateTime ExpenseDate, string? VendorName, string? InvoiceRef);

// ─── Complaints ──────────────────────────────────────────────
public record ComplaintDto(int ComplaintId, string TicketNumber, string Title, string CategoryName, string Priority, string Status, string RaisedBy, string? FlatCode, DateTime RaisedAt, DateTime? DueAt, string? AssignedTo);
public record CreateComplaintRequest(int CategoryId, string Title, string Description, string Priority, int? FlatId, int? BuildingId);
public record UpdateComplaintRequest(string Status, int? AssignedToUserId, string? ResolutionNotes, int? Rating);
public record ComplaintCommentDto(int CommentId, string UserName, string Comment, DateTime CreatedAt);
public record AddCommentRequest(string Comment);

// ─── Visitor ─────────────────────────────────────────────────
public record VisitorLogDto(int LogId, string VisitorName, string? PhoneNumber, string FlatCode, string Purpose, string VisitorType, DateTime EntryTime, DateTime? ExitTime, bool IsInsidePremise, string? VehicleNumber);
public record LogVisitorRequest(string FullName, string? PhoneNumber, int HostFlatId, string Purpose, string VisitorType, string? VehicleNumber, string? PassCode);
public record ExitVisitorRequest(int LogId);
public record CreateVisitorPassRequest(string VisitorName, string? VisitorPhone, int HostFlatId, string Purpose, DateTime ValidFrom, DateTime ValidTo);
public record VisitorPassDto(int PassId, string VisitorName, string FlatCode, string PassCode, DateTime ValidFrom, DateTime ValidTo, bool IsUsed);

// ─── Notice ──────────────────────────────────────────────────
public record NoticeDto(int NoticeId, string Title, string Content, string Category, string TargetScope, DateTime CreatedAt, string CreatedBy, bool IsActive);
public record CreateNoticeRequest(string Title, string Content, string Category, string TargetScope, int? TargetPhaseId, int? TargetBuildingId, bool SendPush, bool SendSMS, bool SendEmail, DateTime? ExpiresAt);

// ─── Amenity ─────────────────────────────────────────────────
public record AmenityDto(int AmenityId, string Name, string AmenityType, decimal BookingFeePerSlot, int SlotDurationMinutes, bool IsActive, int? BuildingId);
public record BookingDto(int BookingId, string AmenityName, string FlatCode, DateOnly BookingDate, string SlotStart, string SlotEnd, string Status, decimal AmountCharged);
public record CreateBookingRequest(int AmenityId, int FlatId, int ResidentId, DateOnly BookingDate, TimeOnly SlotStart, TimeOnly SlotEnd, string? Notes);

// ─── Parking ─────────────────────────────────────────────────
public record ParkingSlotDto(int SlotId, string SlotCode, string Zone, string? Level, string BuildingCode, bool IsActive, bool IsOccupied, string? AssignedTo);
public record AssignParkingRequest(int SlotId, int? FlatId, int? VehicleId, string AssignmentType, DateTime? AssignedTo);

// ─── Staff ───────────────────────────────────────────────────
public record StaffDto(int StaffId, string FullName, string PhoneNumber, string StaffRole, string? BuildingCode, bool IsActive, DateTime JoiningDate);
public record CreateStaffRequest(string FullName, string PhoneNumber, string StaffRole, int? BuildingId, decimal? MonthlySalary, DateTime JoiningDate, string? GateAssigned);
public record AttendanceDto(int AttendanceId, string StaffName, DateTime AttendanceDate, DateTime? CheckIn, DateTime? CheckOut, string Status);
public record MarkAttendanceRequest(int StaffId, string Status, DateTime? CheckIn, DateTime? CheckOut);

// ─── Vendor / Work Orders ────────────────────────────────────
public record VendorDto(int VendorId, string VendorName, string ServiceType, string? ContactPerson, string? PhoneNumber, bool IsActive, DateTime? ContractEnd);
public record CreateVendorRequest(string VendorName, string ServiceType, string? ContactPerson, string? PhoneNumber, string? Email, DateTime? ContractStart, DateTime? ContractEnd, decimal? AMCAmount);
public record WorkOrderDto(int WorkOrderId, string Title, string Status, string? VendorName, string? StaffName, DateTime? ScheduledDate, decimal? EstimatedCost, decimal? ActualCost);
public record CreateWorkOrderRequest(string Title, string Description, int? ComplaintId, int? VendorId, int? StaffId, DateTime? ScheduledDate, decimal? EstimatedCost);

// ─── Meeting ─────────────────────────────────────────────────
public record MeetingDto(int MeetingId, string Title, string MeetingType, DateTime ScheduledAt, string Venue, string Status, int AgendaCount);
public record CreateMeetingRequest(string Title, string MeetingType, DateTime ScheduledAt, string Venue, List<string> AgendaItems);
public record PollDto(int PollId, string Question, string Status, DateTime OpenAt, DateTime CloseAt, int TotalVotes, List<PollOptionResultDto> Options);
public record PollOptionResultDto(int OptionId, string OptionText, int VoteCount, double Percentage);
public record CreatePollRequest(string Question, string TargetScope, DateTime CloseAt, List<string> Options, int? MeetingId, int? RequiredQuorum);
public record CastVoteRequest(int PollId, int OptionId, int FlatId);

// ─── Document ────────────────────────────────────────────────
public record DocumentDto(int DocumentId, string Title, string FileName, string CategoryName, string TargetScope, long? FileSizeBytes, DateTime UploadedAt, string UploadedBy);

// ─── Dashboard ───────────────────────────────────────────────
public record DashboardSummaryDto(
    int TotalFlats, int OccupiedFlats, int VacantFlats,
    decimal CollectedThisMonth, decimal PendingThisMonth,
    int OpenComplaints, int VisitorsToday,
    int ActiveNotices, int StaffPresentToday);

// ─── Pagination ──────────────────────────────────────────────
public record PagedResult<T>(List<T> Items, int TotalCount, int Page, int PageSize);
