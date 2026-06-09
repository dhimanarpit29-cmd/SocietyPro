using System.ComponentModel.DataAnnotations;

namespace SocietyPro.API.Models;

public class SocietySettings
{
    [Key]
    public int SettingsId { get; set; } = 1;
    public string SocietyName { get; set; } = "My Society";
    public string? Tagline { get; set; }
    public string? Address { get; set; }
    public string? City { get; set; }
    public string? State { get; set; }
    public string? Pincode { get; set; }
    public string? ContactEmail { get; set; }
    public string? ContactPhone { get; set; }
    public string? RegistrationNo { get; set; }
    public int? EstablishedYear { get; set; }
    public string? LogoUrl { get; set; }
    public string? WebsiteUrl { get; set; }
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    public string? UpdatedByName { get; set; }
}

public class Role
{
    public int RoleId { get; set; }
    public string RoleName { get; set; } = string.Empty;
    public string? Description { get; set; }
    public ICollection<User> Users { get; set; } = [];
}

public class User
{
    public int UserId { get; set; }
    public int RoleId { get; set; }
    public Role Role { get; set; } = null!;
    // Phase scoping: null = no restriction (SuperAdmin), set = limited to that phase
    public int? PhaseId { get; set; }
    public Phase? Phase { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string? Email { get; set; }
    public string PhoneNumber { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public string? AadhaarNumber { get; set; }
    public string? PANNumber { get; set; }
    public string? ProfilePhoto { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime? LastLogin { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    public ICollection<RefreshToken> RefreshTokens { get; set; } = [];
}

public class AppMenu
{
    [Key]
    public int MenuId { get; set; }
    public string MenuKey { get; set; } = string.Empty;      // e.g. "residents"
    public string MenuName { get; set; } = string.Empty;     // e.g. "Residents"
    public string? Icon { get; set; }
    public string MenuPath { get; set; } = string.Empty;     // e.g. "/residents"
    public int SortOrder { get; set; }
    public bool IsActive { get; set; } = true;
    public ICollection<RoleMenuPermission> RoleMenuPermissions { get; set; } = [];
}

public class RoleMenuPermission
{
    [Key]
    public int PermissionId { get; set; }
    public int RoleId { get; set; }
    public Role Role { get; set; } = null!;
    public int MenuId { get; set; }
    public AppMenu Menu { get; set; } = null!;
}

public class RefreshToken
{
    [Key]
    public int TokenId { get; set; }
    public int UserId { get; set; }
    public User User { get; set; } = null!;
    public string Token { get; set; } = string.Empty;
    public DateTime ExpiresAt { get; set; }
    public bool IsRevoked { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class Resident
{
    public int ResidentId { get; set; }
    public int? UserId { get; set; }
    public User? User { get; set; }
    public int FlatId { get; set; }
    public Flat Flat { get; set; } = null!;
    public string ResidentType { get; set; } = "Owner"; // Owner | Tenant

    // Primary contact (same as User but stored here for NRI country code support)
    public string FullName { get; set; } = string.Empty;
    public string? Email { get; set; }
    public string? PhoneNumber { get; set; }
    public string CountryCode { get; set; } = "+91";
    public string? SecondaryPhone { get; set; }
    public string SecondaryCountryCode { get; set; } = "+91";
    public string? WhatsAppNumber { get; set; }
    public string WhatsAppCountryCode { get; set; } = "+91";

    // Personal info
    public DateOnly? DateOfBirth { get; set; }
    public string? AadhaarNumber { get; set; }
    public string? PanNumber { get; set; }
    public string? Profession { get; set; }
    public string? PermanentAddress { get; set; }
    public bool IsNRI { get; set; } = false;
    public string Nationality { get; set; } = "Indian";

    // Residency
    public DateTime MoveInDate { get; set; }
    public DateTime? MoveOutDate { get; set; }
    public string? MoveOutReason { get; set; }
    public bool IsCurrentResident { get; set; } = true;
    public int FamilyMembers { get; set; } = 1;
    public string? EmergencyContact { get; set; }
    public string? EmergencyPhone { get; set; }

    // Tenancy
    public DateTime? LeaseStartDate { get; set; }
    public DateTime? LeaseEndDate { get; set; }
    public decimal? MonthlyRent { get; set; }
    public decimal? SecurityDeposit { get; set; }

    // Owner info (always capture owner; mandatory for Tenant records)
    public string? OwnerName { get; set; }
    public string? OwnerPhone { get; set; }
    public string OwnerCountryCode { get; set; } = "+91";
    public string? OwnerEmail { get; set; }
    public string? OwnerAadhaar { get; set; }
    public string? OwnerPan { get; set; }

    public string? Notes { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public ICollection<Vehicle> Vehicles { get; set; } = [];
    public ICollection<ResidentDocument> Documents { get; set; } = [];
}

public class ResidentDocument
{
    public int DocumentId { get; set; }
    public int ResidentId { get; set; }
    public Resident Resident { get; set; } = null!;
    public string DocumentType { get; set; } = "Other"; // LeaseAgreement | AadhaarCard | PanCard | Photo | NOC | Other
    public string DocumentName { get; set; } = string.Empty;
    public string? FilePath { get; set; }
    public long? FileSize { get; set; }
    public string? Notes { get; set; }
    public DateTime UploadedAt { get; set; } = DateTime.UtcNow;
    public bool IsActive { get; set; } = true;
}

public class Vehicle
{
    public int VehicleId { get; set; }
    public int ResidentId { get; set; }
    public Resident Resident { get; set; } = null!;
    public string RegistrationNo { get; set; } = string.Empty;
    public string VehicleType { get; set; } = string.Empty;
    public string? Make { get; set; }
    public string? Model { get; set; }
    public string? Color { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
