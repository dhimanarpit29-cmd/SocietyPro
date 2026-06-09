using System.ComponentModel.DataAnnotations;

namespace SocietyPro.API.Models;

public class AmenityType
{
    public int AmenityTypeId { get; set; }
    public string Name { get; set; } = string.Empty;
    public TimeOnly? OpenTime { get; set; }
    public TimeOnly? CloseTime { get; set; }
    public decimal BookingFeePerSlot { get; set; }
    public int SlotDurationMinutes { get; set; } = 60;
    public bool RequiresBooking { get; set; } = true;
    public bool IsActive { get; set; } = true;
}

public class Amenity
{
    public int AmenityId { get; set; }
    public int AmenityTypeId { get; set; }
    public AmenityType AmenityType { get; set; } = null!;
    public int? BuildingId { get; set; }
    public Building? Building { get; set; }
    public string Name { get; set; } = string.Empty;
    public int? Capacity { get; set; }
    public bool IsActive { get; set; } = true;
    public ICollection<AmenityBooking> Bookings { get; set; } = [];
}

public class AmenityBooking
{
    [Key]
    public int BookingId { get; set; }
    public int AmenityId { get; set; }
    public Amenity Amenity { get; set; } = null!;
    public int FlatId { get; set; }
    public Flat Flat { get; set; } = null!;
    public int ResidentId { get; set; }
    public Resident Resident { get; set; } = null!;
    public DateOnly BookingDate { get; set; }
    public TimeOnly SlotStart { get; set; }
    public TimeOnly SlotEnd { get; set; }
    public string Status { get; set; } = "Confirmed";
    public decimal AmountCharged { get; set; }
    public int? PaymentId { get; set; }
    public string? Notes { get; set; }
    public DateTime? CancelledAt { get; set; }
    public int? CancelledBy { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class ParkingSlot
{
    [Key]
    public int SlotId { get; set; }
    public int BuildingId { get; set; }
    public Building Building { get; set; } = null!;
    public string SlotCode { get; set; } = string.Empty;
    public string Zone { get; set; } = "Open";
    public string? Level { get; set; }
    public bool IsActive { get; set; } = true;
    public ICollection<ParkingAssignment> Assignments { get; set; } = [];
}

public class ParkingAssignment
{
    [Key]
    public int AssignmentId { get; set; }
    public int SlotId { get; set; }
    public ParkingSlot Slot { get; set; } = null!;
    public int? FlatId { get; set; }
    public Flat? Flat { get; set; }
    public int? VehicleId { get; set; }
    public Vehicle? Vehicle { get; set; }
    public string AssignmentType { get; set; } = "Resident";
    public DateTime AssignedFrom { get; set; } = DateTime.UtcNow;
    public DateTime? AssignedTo { get; set; }
    public bool IsActive { get; set; } = true;
    public int AssignedBy { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class Staff
{
    public int StaffId { get; set; }
    public int UserId { get; set; }
    public User User { get; set; } = null!;
    public string StaffRole { get; set; } = string.Empty;
    public int? BuildingId { get; set; }
    public Building? Building { get; set; }
    public TimeOnly? ShiftStart { get; set; }
    public TimeOnly? ShiftEnd { get; set; }
    public string? GateAssigned { get; set; }
    public decimal? MonthlySalary { get; set; }
    public DateTime JoiningDate { get; set; }
    public bool IsActive { get; set; } = true;
    public ICollection<StaffAttendance> Attendances { get; set; } = [];
}

public class StaffAttendance
{
    [Key]
    public int AttendanceId { get; set; }
    public int StaffId { get; set; }
    public Staff Staff { get; set; } = null!;
    public DateTime AttendanceDate { get; set; }
    public DateTime? CheckIn { get; set; }
    public DateTime? CheckOut { get; set; }
    public string Status { get; set; } = "Present";
    public string? Notes { get; set; }
}

public class Vendor
{
    public int VendorId { get; set; }
    public string VendorName { get; set; } = string.Empty;
    public string ServiceType { get; set; } = string.Empty;
    public string? ContactPerson { get; set; }
    public string? PhoneNumber { get; set; }
    public string? Email { get; set; }
    public DateTime? ContractStart { get; set; }
    public DateTime? ContractEnd { get; set; }
    public decimal? AMCAmount { get; set; }
    public string? Documents { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class WorkOrder
{
    public int WorkOrderId { get; set; }
    public int? ComplaintId { get; set; }
    public Complaint? Complaint { get; set; }
    public int? VendorId { get; set; }
    public Vendor? Vendor { get; set; }
    public int? StaffId { get; set; }
    public Staff? Staff { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public DateTime? ScheduledDate { get; set; }
    public DateTime? CompletedAt { get; set; }
    public string Status { get; set; } = "Pending";
    public decimal? EstimatedCost { get; set; }
    public decimal? ActualCost { get; set; }
    public int CreatedBy { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class Meeting
{
    public int MeetingId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string MeetingType { get; set; } = "Committee";
    public DateTime ScheduledAt { get; set; }
    public DateTime? EndAt { get; set; }
    public string Venue { get; set; } = string.Empty;
    public string TargetScope { get; set; } = "Society";
    public string Status { get; set; } = "Scheduled";
    public string? MinutesDoc { get; set; }
    public int CreatedBy { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public ICollection<MeetingAgenda> Agendas { get; set; } = [];
}

public class MeetingAgenda
{
    [Key]
    public int AgendaId { get; set; }
    public int MeetingId { get; set; }
    public Meeting Meeting { get; set; } = null!;
    public int ItemOrder { get; set; }
    public string AgendaItem { get; set; } = string.Empty;
    public string? Notes { get; set; }
}

public class Poll
{
    public int PollId { get; set; }
    public int? MeetingId { get; set; }
    public Meeting? Meeting { get; set; }
    public string Question { get; set; } = string.Empty;
    public string TargetScope { get; set; } = "Society";
    public DateTime OpenAt { get; set; } = DateTime.UtcNow;
    public DateTime CloseAt { get; set; }
    public string Status { get; set; } = "Active";
    public int? RequiredQuorum { get; set; }
    public int CreatedBy { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public ICollection<PollOption> Options { get; set; } = [];
    public ICollection<PollVote> Votes { get; set; } = [];
}

public class PollOption
{
    [Key]
    public int OptionId { get; set; }
    public int PollId { get; set; }
    public Poll Poll { get; set; } = null!;
    public string OptionText { get; set; } = string.Empty;
    public int DisplayOrder { get; set; }
}

public class PollVote
{
    [Key]
    public int VoteId { get; set; }
    public int PollId { get; set; }
    public Poll Poll { get; set; } = null!;
    public int OptionId { get; set; }
    public PollOption Option { get; set; } = null!;
    public int FlatId { get; set; }
    public Flat Flat { get; set; } = null!;
    public int VotedByUserId { get; set; }
    public User VotedByUser { get; set; } = null!;
    public DateTime VotedAt { get; set; } = DateTime.UtcNow;
}

public class DocumentCategory
{
    [Key]
    public int CategoryId { get; set; }
    public string CategoryName { get; set; } = string.Empty;
}

public class Document
{
    public int DocumentId { get; set; }
    public int CategoryId { get; set; }
    public DocumentCategory Category { get; set; } = null!;
    public string Title { get; set; } = string.Empty;
    public string FileName { get; set; } = string.Empty;
    public string FilePath { get; set; } = string.Empty;
    public long? FileSizeBytes { get; set; }
    public string? MimeType { get; set; }
    public string TargetScope { get; set; } = "Society";
    public int? PhaseId { get; set; }
    public Phase? Phase { get; set; }
    public int? BuildingId { get; set; }
    public Building? Building { get; set; }
    public int UploadedBy { get; set; }
    public User UploadedByUser { get; set; } = null!;
    public DateTime UploadedAt { get; set; } = DateTime.UtcNow;
    public bool IsActive { get; set; } = true;
}

public class AuditLog
{
    [Key]
    public long AuditId { get; set; }
    public int? UserId { get; set; }
    public User? User { get; set; }
    public string Action { get; set; } = string.Empty;
    public string? EntityType { get; set; }
    public int? EntityId { get; set; }
    public string? OldValues { get; set; }
    public string? NewValues { get; set; }
    public string? IPAddress { get; set; }
    public string? UserAgent { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
