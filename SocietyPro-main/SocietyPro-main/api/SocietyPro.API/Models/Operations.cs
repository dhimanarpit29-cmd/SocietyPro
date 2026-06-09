using System.ComponentModel.DataAnnotations;

namespace SocietyPro.API.Models;

public class ComplaintCategory
{
    [Key]
    public int CategoryId { get; set; }
    public string CategoryName { get; set; } = string.Empty;
    public int DefaultSLAHours { get; set; } = 24;
}

public class Complaint
{
    public int ComplaintId { get; set; }
    public string TicketNumber { get; set; } = string.Empty;
    public int RaisedByUserId { get; set; }
    public User RaisedByUser { get; set; } = null!;
    public int? FlatId { get; set; }
    public Flat? Flat { get; set; }
    public int? BuildingId { get; set; }
    public Building? Building { get; set; }
    public int CategoryId { get; set; }
    public ComplaintCategory Category { get; set; } = null!;
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Priority { get; set; } = "Medium";
    public string Status { get; set; } = "Open";
    public int? AssignedToUserId { get; set; }
    public User? AssignedToUser { get; set; }
    public DateTime? AssignedAt { get; set; }
    public DateTime? ResolvedAt { get; set; }
    public DateTime? ClosedAt { get; set; }
    public string? ResolutionNotes { get; set; }
    public int? Rating { get; set; }
    public DateTime RaisedAt { get; set; } = DateTime.UtcNow;
    public DateTime? DueAt { get; set; }
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    public ICollection<ComplaintComment> Comments { get; set; } = [];
}

public class ComplaintComment
{
    [Key]
    public int CommentId { get; set; }
    public int ComplaintId { get; set; }
    public Complaint Complaint { get; set; } = null!;
    public int UserId { get; set; }
    public User User { get; set; } = null!;
    public string Comment { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class Visitor
{
    public int VisitorId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string? PhoneNumber { get; set; }
    public string? PhotoUrl { get; set; }
    public bool IsBlacklisted { get; set; }
    public string? BlacklistReason { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class VisitorPass
{
    [Key]
    public int PassId { get; set; }
    public int VisitorId { get; set; }
    public Visitor Visitor { get; set; } = null!;
    public int HostFlatId { get; set; }
    public Flat HostFlat { get; set; } = null!;
    public int HostResidentId { get; set; }
    public Resident HostResident { get; set; } = null!;
    public string Purpose { get; set; } = string.Empty;
    public DateTime ValidFrom { get; set; }
    public DateTime ValidTo { get; set; }
    public string PassCode { get; set; } = string.Empty;
    public bool IsUsed { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class VisitorLog
{
    [Key]
    public int LogId { get; set; }
    public int VisitorId { get; set; }
    public Visitor Visitor { get; set; } = null!;
    public int? PassId { get; set; }
    public VisitorPass? Pass { get; set; }
    public int HostFlatId { get; set; }
    public Flat HostFlat { get; set; } = null!;
    public string Purpose { get; set; } = string.Empty;
    public string VisitorType { get; set; } = string.Empty;
    public string? VehicleNumber { get; set; }
    public DateTime EntryTime { get; set; } = DateTime.UtcNow;
    public DateTime? ExitTime { get; set; }
    public string? EntryGate { get; set; }
    public int LoggedByUserId { get; set; }
    public User LoggedByUser { get; set; } = null!;
    public bool IsInsidePremise { get; set; } = true;
}

public class Notice
{
    public int NoticeId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;
    public string Category { get; set; } = "General";
    public string TargetScope { get; set; } = "Society";
    public int? TargetPhaseId { get; set; }
    public int? TargetBuildingId { get; set; }
    public int? TargetFloorId { get; set; }
    public int? TargetFlatId { get; set; }
    public bool SendPush { get; set; } = true;
    public bool SendSMS { get; set; } = true;
    public bool SendEmail { get; set; }
    public DateTime? PublishedAt { get; set; }
    public DateTime? ExpiresAt { get; set; }
    public bool IsActive { get; set; } = true;
    public int CreatedBy { get; set; }
    public User CreatedByUser { get; set; } = null!;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class SecurityIncident
{
    [Key]
    public int IncidentId { get; set; }
    public string IncidentNumber { get; set; } = string.Empty;
    public int ReportedByStaffId { get; set; }
    public Staff ReportedByStaff { get; set; } = null!;
    public int? BuildingId { get; set; }
    public Building? Building { get; set; }
    public string IncidentType { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Severity { get; set; } = "Low";
    public DateTime OccurredAt { get; set; }
    public DateTime? ResolvedAt { get; set; }
    public string? ActionTaken { get; set; }
    public string Status { get; set; } = "Open";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
