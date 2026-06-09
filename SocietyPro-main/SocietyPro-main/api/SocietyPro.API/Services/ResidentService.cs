using Microsoft.EntityFrameworkCore;
using SocietyPro.API.Data;
using SocietyPro.API.DTOs;
using SocietyPro.API.Models;
using System.Security.Claims;

namespace SocietyPro.API.Services;

// ─── Current User Context (phase scoping) ─────────────────────

public interface ICurrentUserContext
{
    int? PhaseId { get; }
    int? UserId { get; }
    string? RoleName { get; }
    bool IsSuperAdmin { get; }
}

public class CurrentUserContext(IHttpContextAccessor httpContextAccessor) : ICurrentUserContext
{
    private ClaimsPrincipal? Principal => httpContextAccessor.HttpContext?.User;
    public int? UserId => int.TryParse(Principal?.FindFirst(ClaimTypes.NameIdentifier)?.Value, out var id) ? id : null;
    public string? RoleName => Principal?.FindFirst(ClaimTypes.Role)?.Value;
    public bool IsSuperAdmin => RoleName == "SuperAdmin";
    public int? PhaseId
    {
        get
        {
            if (IsSuperAdmin) return null;
            var val = Principal?.FindFirst("phaseId")?.Value;
            return int.TryParse(val, out var pid) ? pid : null;
        }
    }
}

public interface IResidentService
{
    Task<PagedResult<ResidentDto>> GetResidentsAsync(int? flatId, int? buildingId, int? phaseId, string? residentType, string? search, bool includeHistory, int page, int pageSize);
    Task<ResidentDetailDto> GetResidentByIdAsync(int residentId);
    Task<List<ResidentDto>> GetFlatHistoryAsync(int flatId);
    Task<ResidentDetailDto> CreateResidentAsync(CreateResidentRequest request);
    Task<ResidentDetailDto> UpdateResidentAsync(int residentId, UpdateResidentRequest request);
    Task MoveOutAsync(int residentId, DateTime moveOutDate, string? reason);
    Task<List<VehicleDto>> GetVehiclesAsync(int residentId);
    Task<VehicleDto> AddVehicleAsync(AddVehicleRequest request);
    Task RemoveVehicleAsync(int vehicleId);
    Task<List<ResidentDocumentDto>> GetDocumentsAsync(int residentId);
    Task<ResidentDocumentDto> AddDocumentAsync(int residentId, AddDocumentRequest request);
    Task RemoveDocumentAsync(int documentId);
}

public class ResidentService(AppDbContext db, ICurrentUserContext ctx) : IResidentService
{
    private IQueryable<Resident> BaseQuery() =>
        db.Residents
            .Include(r => r.Flat).ThenInclude(f => f.Building).ThenInclude(b => b.Phase)
            .Include(r => r.Vehicles.Where(v => v.IsActive))
            .Include(r => r.Documents.Where(d => d.IsActive));

    private static ResidentDto ToDto(Resident r) =>
        new(r.ResidentId, r.UserId, r.FullName, r.PhoneNumber, r.Email,
            r.Flat.FlatCode, r.Flat.Building.BuildingCode, r.ResidentType,
            r.MoveInDate, r.MoveOutDate, r.IsCurrentResident, r.FamilyMembers,
            r.CountryCode, r.SecondaryPhone, r.WhatsAppNumber, r.IsNRI, r.Nationality,
            r.Profession, r.EmergencyContact, r.EmergencyPhone);

    private static ResidentDetailDto ToDetailDto(Resident r) =>
        new(r.ResidentId, r.UserId, r.FullName, r.Email, r.PhoneNumber,
            r.Flat.FlatCode, r.Flat.Building.BuildingCode, r.FlatId, r.ResidentType,
            r.CountryCode, r.SecondaryPhone, r.SecondaryCountryCode,
            r.WhatsAppNumber, r.WhatsAppCountryCode,
            r.DateOfBirth, r.AadhaarNumber, r.PanNumber,
            r.Profession, r.PermanentAddress, r.IsNRI, r.Nationality,
            r.MoveInDate, r.MoveOutDate, r.MoveOutReason,
            r.IsCurrentResident, r.FamilyMembers,
            r.EmergencyContact, r.EmergencyPhone,
            r.LeaseStartDate, r.LeaseEndDate, r.MonthlyRent, r.SecurityDeposit,
            r.OwnerName, r.OwnerPhone, r.OwnerCountryCode, r.OwnerEmail, r.OwnerAadhaar, r.OwnerPan,
            r.Notes,
            r.Vehicles.Select(v => new VehicleDto(v.VehicleId, v.RegistrationNo, v.VehicleType, v.Make, v.Model, v.Color)).ToList(),
            r.Documents.Select(d => new ResidentDocumentDto(d.DocumentId, d.DocumentType, d.DocumentName, d.FilePath, d.FileSize, d.Notes, d.UploadedAt, d.IsActive)).ToList());

    public async Task<PagedResult<ResidentDto>> GetResidentsAsync(int? flatId, int? buildingId, int? phaseId, string? residentType, string? search, bool includeHistory, int page, int pageSize)
    {
        var q = BaseQuery().AsQueryable();
        if (!includeHistory) q = q.Where(r => r.IsCurrentResident);
        if (ctx.PhaseId.HasValue) q = q.Where(r => r.Flat.Building.PhaseId == ctx.PhaseId);
        if (phaseId.HasValue)    q = q.Where(r => r.Flat.Building.PhaseId == phaseId);
        if (flatId.HasValue)     q = q.Where(r => r.FlatId == flatId);
        if (buildingId.HasValue) q = q.Where(r => r.Flat.BuildingId == buildingId);
        if (!string.IsNullOrEmpty(residentType)) q = q.Where(r => r.ResidentType == residentType);
        if (!string.IsNullOrEmpty(search))
            q = q.Where(r => r.FullName.Contains(search) || (r.PhoneNumber != null && r.PhoneNumber.Contains(search)) || r.Flat.FlatCode.Contains(search));

        var total = await q.CountAsync();
        var items = await q.OrderBy(r => r.Flat.FlatCode).ThenByDescending(r => r.MoveInDate)
            .Skip((page - 1) * pageSize).Take(pageSize)
            .ToListAsync();
        return new PagedResult<ResidentDto>(items.Select(ToDto).ToList(), total, page, pageSize);
    }

    public async Task<ResidentDetailDto> GetResidentByIdAsync(int residentId)
    {
        var r = await BaseQuery().FirstOrDefaultAsync(r => r.ResidentId == residentId)
            ?? throw new KeyNotFoundException("Resident not found.");
        return ToDetailDto(r);
    }

    public async Task<List<ResidentDto>> GetFlatHistoryAsync(int flatId) =>
        (await BaseQuery().Where(r => r.FlatId == flatId).OrderByDescending(r => r.MoveInDate).ToListAsync())
        .Select(ToDto).ToList();

    public async Task<ResidentDetailDto> CreateResidentAsync(CreateResidentRequest req)
    {
        var flat = await db.Flats.FindAsync(req.FlatId) ?? throw new KeyNotFoundException("Flat not found.");

        var resident = MapCreate(req);
        resident.FlatId = req.FlatId;
        db.Residents.Add(resident);

        flat.OccupancyStatus = req.ResidentType == "Owner" ? "Owner-Occupied" : "Tenant-Occupied";
        await db.SaveChangesAsync();

        return await GetResidentByIdAsync(resident.ResidentId);
    }

    public async Task<ResidentDetailDto> UpdateResidentAsync(int residentId, UpdateResidentRequest req)
    {
        var r = await db.Residents.FindAsync(residentId) ?? throw new KeyNotFoundException("Resident not found.");
        MapUpdate(r, req);
        await db.SaveChangesAsync();
        return await GetResidentByIdAsync(residentId);
    }

    public async Task MoveOutAsync(int residentId, DateTime moveOutDate, string? reason)
    {
        var r = await db.Residents.Include(r => r.Flat)
            .FirstOrDefaultAsync(r => r.ResidentId == residentId) ?? throw new KeyNotFoundException("Resident not found.");
        r.MoveOutDate       = moveOutDate;
        r.MoveOutReason     = reason;
        r.IsCurrentResident = false;
        r.Flat.OccupancyStatus = "Vacant";
        await db.SaveChangesAsync();
    }

    public async Task<List<VehicleDto>> GetVehiclesAsync(int residentId) =>
        await db.Vehicles.Where(v => v.ResidentId == residentId && v.IsActive)
            .Select(v => new VehicleDto(v.VehicleId, v.RegistrationNo, v.VehicleType, v.Make, v.Model, v.Color))
            .ToListAsync();

    public async Task<VehicleDto> AddVehicleAsync(AddVehicleRequest req)
    {
        var vehicle = new Vehicle
        {
            ResidentId = req.ResidentId, RegistrationNo = req.RegistrationNo,
            VehicleType = req.VehicleType, Make = req.Make, Model = req.Model, Color = req.Color
        };
        db.Vehicles.Add(vehicle);
        await db.SaveChangesAsync();
        return new VehicleDto(vehicle.VehicleId, vehicle.RegistrationNo, vehicle.VehicleType, vehicle.Make, vehicle.Model, vehicle.Color);
    }

    public async Task RemoveVehicleAsync(int vehicleId)
    {
        var v = await db.Vehicles.FindAsync(vehicleId) ?? throw new KeyNotFoundException("Vehicle not found.");
        v.IsActive = false;
        await db.SaveChangesAsync();
    }

    public async Task<List<ResidentDocumentDto>> GetDocumentsAsync(int residentId) =>
        await db.ResidentDocuments.Where(d => d.ResidentId == residentId && d.IsActive)
            .Select(d => new ResidentDocumentDto(d.DocumentId, d.DocumentType, d.DocumentName, d.FilePath, d.FileSize, d.Notes, d.UploadedAt, d.IsActive))
            .ToListAsync();

    public async Task<ResidentDocumentDto> AddDocumentAsync(int residentId, AddDocumentRequest req)
    {
        var doc = new ResidentDocument
        {
            ResidentId = residentId,
            DocumentType = req.DocumentType,
            DocumentName = req.DocumentName,
            Notes = req.Notes
        };
        db.ResidentDocuments.Add(doc);
        await db.SaveChangesAsync();
        return new ResidentDocumentDto(doc.DocumentId, doc.DocumentType, doc.DocumentName, doc.FilePath, doc.FileSize, doc.Notes, doc.UploadedAt, doc.IsActive);
    }

    public async Task RemoveDocumentAsync(int documentId)
    {
        var d = await db.ResidentDocuments.FindAsync(documentId) ?? throw new KeyNotFoundException("Document not found.");
        d.IsActive = false;
        await db.SaveChangesAsync();
    }

    // ── Field mapping helpers ─────────────────────────────────
    private static Resident MapCreate(CreateResidentRequest req) => new()
    {
        FullName           = req.FullName,
        Email              = req.Email,
        PhoneNumber        = req.PhoneNumber,
        ResidentType       = req.ResidentType,
        CountryCode        = req.CountryCode ?? "+91",
        SecondaryPhone     = req.SecondaryPhone,
        SecondaryCountryCode = req.SecondaryCountryCode ?? "+91",
        WhatsAppNumber     = req.WhatsAppNumber,
        WhatsAppCountryCode = req.WhatsAppCountryCode ?? "+91",
        DateOfBirth        = req.DateOfBirth,
        AadhaarNumber      = req.AadhaarNumber,
        PanNumber          = req.PanNumber,
        Profession         = req.Profession,
        PermanentAddress   = req.PermanentAddress,
        IsNRI              = req.IsNRI,
        Nationality        = req.Nationality ?? "Indian",
        MoveInDate         = req.MoveInDate,
        FamilyMembers      = req.FamilyMembers,
        EmergencyContact   = req.EmergencyContact,
        EmergencyPhone     = req.EmergencyPhone,
        LeaseStartDate     = req.LeaseStartDate,
        LeaseEndDate       = req.LeaseEndDate,
        MonthlyRent        = req.MonthlyRent,
        SecurityDeposit    = req.SecurityDeposit,
        OwnerName          = req.OwnerName,
        OwnerPhone         = req.OwnerPhone,
        OwnerCountryCode   = req.OwnerCountryCode ?? "+91",
        OwnerEmail         = req.OwnerEmail,
        OwnerAadhaar       = req.OwnerAadhaar,
        OwnerPan           = req.OwnerPan,
        Notes              = req.Notes
    };

    private static void MapUpdate(Resident r, UpdateResidentRequest req)
    {
        r.FullName           = req.FullName;
        r.Email              = req.Email;
        r.PhoneNumber        = req.PhoneNumber;
        r.ResidentType       = req.ResidentType;
        r.CountryCode        = req.CountryCode ?? "+91";
        r.SecondaryPhone     = req.SecondaryPhone;
        r.SecondaryCountryCode = req.SecondaryCountryCode ?? "+91";
        r.WhatsAppNumber     = req.WhatsAppNumber;
        r.WhatsAppCountryCode = req.WhatsAppCountryCode ?? "+91";
        r.DateOfBirth        = req.DateOfBirth;
        r.AadhaarNumber      = req.AadhaarNumber;
        r.PanNumber          = req.PanNumber;
        r.Profession         = req.Profession;
        r.PermanentAddress   = req.PermanentAddress;
        r.IsNRI              = req.IsNRI;
        r.Nationality        = req.Nationality ?? "Indian";
        r.MoveInDate         = req.MoveInDate;
        r.FamilyMembers      = req.FamilyMembers;
        r.EmergencyContact   = req.EmergencyContact;
        r.EmergencyPhone     = req.EmergencyPhone;
        r.LeaseStartDate     = req.LeaseStartDate;
        r.LeaseEndDate       = req.LeaseEndDate;
        r.MonthlyRent        = req.MonthlyRent;
        r.SecurityDeposit    = req.SecurityDeposit;
        r.OwnerName          = req.OwnerName;
        r.OwnerPhone         = req.OwnerPhone;
        r.OwnerCountryCode   = req.OwnerCountryCode ?? "+91";
        r.OwnerEmail         = req.OwnerEmail;
        r.OwnerAadhaar       = req.OwnerAadhaar;
        r.OwnerPan           = req.OwnerPan;
        r.Notes              = req.Notes;
    }
}
