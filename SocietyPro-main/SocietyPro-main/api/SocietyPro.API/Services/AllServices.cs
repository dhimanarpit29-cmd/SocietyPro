using Microsoft.EntityFrameworkCore;
using SocietyPro.API.Data;
using SocietyPro.API.DTOs;
using SocietyPro.API.Models;

namespace SocietyPro.API.Services;

// ─── User Admin Service ───────────────────────────────────────

public interface IUserAdminService
{
    Task<List<UserDto>> GetUsersAsync();
    Task<UserDto> GetUserAsync(int userId);
    Task<UserDto> CreateUserAsync(CreateUserRequest request);
    Task<UserDto> UpdateUserAsync(int userId, UpdateUserRequest request);
    Task DeleteUserAsync(int userId);
    Task<List<MenuDto>> GetMenusAsync();
    Task<List<RolePermissionsDto>> GetAllRolePermissionsAsync();
    Task<RolePermissionsDto> GetRolePermissionsAsync(int roleId);
    Task UpdateRolePermissionsAsync(UpdateRolePermissionsRequest request);
    Task<List<PhaseDto>> GetPhasesAsync();
    Task<List<(int RoleId, string RoleName)>> GetRolesAsync();
}

public class UserAdminService(AppDbContext db) : IUserAdminService
{
    private static UserDto ToDto(User u) =>
        new(u.UserId, u.FullName, u.Email, u.PhoneNumber, u.Role.RoleName, u.RoleId,
            u.IsActive, u.PhaseId, u.Phase?.PhaseName);

    public async Task<List<UserDto>> GetUsersAsync() =>
        await db.Users.Include(u => u.Role).Include(u => u.Phase)
            .OrderBy(u => u.FullName)
            .Select(u => new UserDto(u.UserId, u.FullName, u.Email, u.PhoneNumber,
                u.Role.RoleName, u.RoleId, u.IsActive, u.PhaseId, u.Phase != null ? u.Phase.PhaseName : null))
            .ToListAsync();

    public async Task<UserDto> GetUserAsync(int userId)
    {
        var u = await db.Users.Include(u => u.Role).Include(u => u.Phase)
            .FirstOrDefaultAsync(u => u.UserId == userId) ?? throw new KeyNotFoundException("User not found.");
        return ToDto(u);
    }

    public async Task<UserDto> CreateUserAsync(CreateUserRequest req)
    {
        if (await db.Users.AnyAsync(u => u.PhoneNumber == req.PhoneNumber))
            throw new InvalidOperationException("Phone number already registered.");
        if (!string.IsNullOrEmpty(req.Email) && await db.Users.AnyAsync(u => u.Email == req.Email))
            throw new InvalidOperationException("Email already registered.");

        var user = new User
        {
            FullName     = req.FullName.Trim(),
            Email        = req.Email?.Trim().ToLowerInvariant(),
            PhoneNumber  = req.PhoneNumber.Trim(),
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(req.Password),
            RoleId       = req.RoleId,
            PhaseId      = req.PhaseId,
            IsActive     = true
        };
        db.Users.Add(user);
        await db.SaveChangesAsync();
        await db.Entry(user).Reference(u => u.Role).LoadAsync();
        if (user.PhaseId.HasValue) await db.Entry(user).Reference(u => u.Phase).LoadAsync();
        return ToDto(user);
    }

    public async Task<UserDto> UpdateUserAsync(int userId, UpdateUserRequest req)
    {
        var user = await db.Users.Include(u => u.Role).Include(u => u.Phase)
            .FirstOrDefaultAsync(u => u.UserId == userId) ?? throw new KeyNotFoundException("User not found.");
        user.FullName  = req.FullName.Trim();
        user.Email     = req.Email?.Trim().ToLowerInvariant();
        user.PhoneNumber = req.PhoneNumber.Trim();
        user.RoleId    = req.RoleId;
        user.PhaseId   = req.PhaseId;
        user.IsActive  = req.IsActive;
        user.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();
        await db.Entry(user).Reference(u => u.Role).LoadAsync();
        if (user.PhaseId.HasValue) await db.Entry(user).Reference(u => u.Phase).LoadAsync();
        return ToDto(user);
    }

    public async Task DeleteUserAsync(int userId)
    {
        var user = await db.Users.FindAsync(userId) ?? throw new KeyNotFoundException("User not found.");
        db.Users.Remove(user);
        await db.SaveChangesAsync();
    }

    public async Task<List<MenuDto>> GetMenusAsync() =>
        await db.Menus.Where(m => m.IsActive).OrderBy(m => m.SortOrder)
            .Select(m => new MenuDto(m.MenuId, m.MenuKey, m.MenuName, m.Icon, m.MenuPath, m.SortOrder, m.IsActive))
            .ToListAsync();

    public async Task<List<RolePermissionsDto>> GetAllRolePermissionsAsync()
    {
        var roles = await db.Roles.ToListAsync();
        var perms = await db.RoleMenuPermissions.ToListAsync();
        return roles.Select(r => new RolePermissionsDto(
            r.RoleId, r.RoleName,
            perms.Where(p => p.RoleId == r.RoleId).Select(p => p.MenuId).ToList()))
            .ToList();
    }

    public async Task<RolePermissionsDto> GetRolePermissionsAsync(int roleId)
    {
        var role = await db.Roles.FindAsync(roleId) ?? throw new KeyNotFoundException("Role not found.");
        var menuIds = await db.RoleMenuPermissions.Where(p => p.RoleId == roleId).Select(p => p.MenuId).ToListAsync();
        return new RolePermissionsDto(role.RoleId, role.RoleName, menuIds);
    }

    public async Task UpdateRolePermissionsAsync(UpdateRolePermissionsRequest req)
    {
        var existing = await db.RoleMenuPermissions.Where(p => p.RoleId == req.RoleId).ToListAsync();
        db.RoleMenuPermissions.RemoveRange(existing);
        db.RoleMenuPermissions.AddRange(req.MenuIds.Select(mid => new RoleMenuPermission { RoleId = req.RoleId, MenuId = mid }));
        await db.SaveChangesAsync();
    }

    public async Task<List<PhaseDto>> GetPhasesAsync() =>
        await db.Phases.Include(p => p.Buildings)
            .Select(p => new PhaseDto(p.PhaseId, p.PhaseName, p.PhaseCode, p.Buildings.Count))
            .ToListAsync();

    public async Task<List<(int RoleId, string RoleName)>> GetRolesAsync() =>
        await db.Roles.Select(r => new ValueTuple<int, string>(r.RoleId, r.RoleName)).ToListAsync();
}

// ─── Society Settings ─────────────────────────────────────────

public interface ISocietySettingsService
{
    Task<SocietySettingsDto> GetAsync();
    Task<SocietySettingsDto> UpdateAsync(UpdateSocietySettingsRequest request, string updatedByName);
}

public class SocietySettingsService(AppDbContext db) : ISocietySettingsService
{
    public async Task<SocietySettingsDto> GetAsync()
    {
        var s = await db.SocietySettings.FirstOrDefaultAsync()
            ?? new SocietySettings { SocietyName = "My Society" };
        return ToDto(s);
    }

    public async Task<SocietySettingsDto> UpdateAsync(UpdateSocietySettingsRequest req, string updatedByName)
    {
        var s = await db.SocietySettings.FirstOrDefaultAsync();
        if (s is null)
        {
            s = new SocietySettings();
            db.SocietySettings.Add(s);
        }
        s.SocietyName    = req.SocietyName.Trim();
        s.Tagline        = req.Tagline?.Trim();
        s.Address        = req.Address?.Trim();
        s.City           = req.City?.Trim();
        s.State          = req.State?.Trim();
        s.Pincode        = req.Pincode?.Trim();
        s.ContactEmail   = req.ContactEmail?.Trim();
        s.ContactPhone   = req.ContactPhone?.Trim();
        s.RegistrationNo = req.RegistrationNo?.Trim();
        s.EstablishedYear = req.EstablishedYear;
        s.LogoUrl        = req.LogoUrl?.Trim();
        s.WebsiteUrl     = req.WebsiteUrl?.Trim();
        s.UpdatedAt      = DateTime.UtcNow;
        s.UpdatedByName  = updatedByName;
        await db.SaveChangesAsync();
        return ToDto(s);
    }

    private static SocietySettingsDto ToDto(SocietySettings s) =>
        new(s.SocietyName, s.Tagline, s.Address, s.City, s.State, s.Pincode,
            s.ContactEmail, s.ContactPhone, s.RegistrationNo, s.EstablishedYear,
            s.LogoUrl, s.WebsiteUrl, s.UpdatedAt, s.UpdatedByName);
}



public interface IComplaintService
{
    Task<PagedResult<ComplaintDto>> GetComplaintsAsync(string? status, string? priority, int? buildingId, int? userId, int page, int pageSize);
    Task<ComplaintDto> GetByIdAsync(int id);
    Task<ComplaintDto> CreateAsync(CreateComplaintRequest request, int userId);
    Task<ComplaintDto> UpdateAsync(int id, UpdateComplaintRequest request);
    Task<List<ComplaintCommentDto>> GetCommentsAsync(int complaintId);
    Task AddCommentAsync(int complaintId, int userId, string comment);
}

public class ComplaintService(AppDbContext db) : IComplaintService
{
    public async Task<PagedResult<ComplaintDto>> GetComplaintsAsync(string? status, string? priority, int? buildingId, int? userId, int page, int pageSize)
    {
        var q = db.Complaints.Include(c => c.RaisedByUser).Include(c => c.Category)
            .Include(c => c.Flat).ThenInclude(f => f!.Building)
            .Include(c => c.AssignedToUser).AsQueryable();
        if (!string.IsNullOrEmpty(status))   q = q.Where(c => c.Status == status);
        if (!string.IsNullOrEmpty(priority)) q = q.Where(c => c.Priority == priority);
        if (buildingId.HasValue)             q = q.Where(c => c.BuildingId == buildingId || (c.Flat != null && c.Flat.BuildingId == buildingId));
        if (userId.HasValue)                 q = q.Where(c => c.RaisedByUserId == userId);

        var total = await q.CountAsync();
        var items = await q.OrderByDescending(c => c.RaisedAt)
            .Skip((page - 1) * pageSize).Take(pageSize)
            .Select(c => new ComplaintDto(c.ComplaintId, c.TicketNumber, c.Title, c.Category.CategoryName,
                c.Priority, c.Status, c.RaisedByUser.FullName, c.Flat != null ? c.Flat.FlatCode : null,
                c.RaisedAt, c.DueAt, c.AssignedToUser != null ? c.AssignedToUser.FullName : null))
            .ToListAsync();
        return new PagedResult<ComplaintDto>(items, total, page, pageSize);
    }

    public async Task<ComplaintDto> GetByIdAsync(int id) =>
        await db.Complaints.Include(c => c.RaisedByUser).Include(c => c.Category)
            .Include(c => c.Flat).ThenInclude(f => f!.Building).Include(c => c.AssignedToUser)
            .Where(c => c.ComplaintId == id)
            .Select(c => new ComplaintDto(c.ComplaintId, c.TicketNumber, c.Title, c.Category.CategoryName,
                c.Priority, c.Status, c.RaisedByUser.FullName, c.Flat != null ? c.Flat.FlatCode : null,
                c.RaisedAt, c.DueAt, c.AssignedToUser != null ? c.AssignedToUser.FullName : null))
            .FirstOrDefaultAsync() ?? throw new KeyNotFoundException("Complaint not found.");

    public async Task<ComplaintDto> CreateAsync(CreateComplaintRequest req, int userId)
    {
        var count = await db.Complaints.CountAsync();
        var category = await db.ComplaintCategories.FindAsync(req.CategoryId) ?? throw new KeyNotFoundException("Category not found.");
        var complaint = new Complaint
        {
            TicketNumber    = $"CMP-{(count + 1):D5}",
            RaisedByUserId  = userId,
            CategoryId      = req.CategoryId,
            Title           = req.Title,
            Description     = req.Description,
            Priority        = req.Priority,
            FlatId          = req.FlatId,
            BuildingId      = req.BuildingId,
            DueAt           = DateTime.UtcNow.AddHours(category.DefaultSLAHours)
        };
        db.Complaints.Add(complaint);
        await db.SaveChangesAsync();
        return await GetByIdAsync(complaint.ComplaintId);
    }

    public async Task<ComplaintDto> UpdateAsync(int id, UpdateComplaintRequest req)
    {
        var c = await db.Complaints.FindAsync(id) ?? throw new KeyNotFoundException("Complaint not found.");
        c.Status = req.Status;
        if (req.AssignedToUserId.HasValue) { c.AssignedToUserId = req.AssignedToUserId; c.AssignedAt = DateTime.UtcNow; }
        if (!string.IsNullOrEmpty(req.ResolutionNotes)) c.ResolutionNotes = req.ResolutionNotes;
        if (req.Rating.HasValue) c.Rating = req.Rating;
        if (req.Status == "Resolved") c.ResolvedAt = DateTime.UtcNow;
        if (req.Status == "Closed")   c.ClosedAt = DateTime.UtcNow;
        c.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();
        return await GetByIdAsync(id);
    }

    public async Task<List<ComplaintCommentDto>> GetCommentsAsync(int complaintId) =>
        await db.ComplaintComments.Include(c => c.User)
            .Where(c => c.ComplaintId == complaintId).OrderBy(c => c.CreatedAt)
            .Select(c => new ComplaintCommentDto(c.CommentId, c.User.FullName, c.Comment, c.CreatedAt))
            .ToListAsync();

    public async Task AddCommentAsync(int complaintId, int userId, string comment)
    {
        db.ComplaintComments.Add(new ComplaintComment { ComplaintId = complaintId, UserId = userId, Comment = comment });
        await db.SaveChangesAsync();
    }
}

public interface IVisitorService
{
    Task<PagedResult<VisitorLogDto>> GetLogsAsync(int? flatId, int? buildingId, bool? insideOnly, int page, int pageSize);
    Task<VisitorLogDto> LogEntryAsync(LogVisitorRequest request, int guardUserId);
    Task LogExitAsync(int logId);
    Task<VisitorPassDto> CreatePassAsync(CreateVisitorPassRequest request, int residentUserId);
    Task<List<VisitorPassDto>> GetPassesAsync(int residentId);
}

public class VisitorService(AppDbContext db) : IVisitorService
{
    public async Task<PagedResult<VisitorLogDto>> GetLogsAsync(int? flatId, int? buildingId, bool? insideOnly, int page, int pageSize)
    {
        var q = db.VisitorLogs.Include(l => l.Visitor).Include(l => l.HostFlat).ThenInclude(f => f.Building).AsQueryable();
        if (flatId.HasValue)    q = q.Where(l => l.HostFlatId == flatId);
        if (buildingId.HasValue) q = q.Where(l => l.HostFlat.BuildingId == buildingId);
        if (insideOnly == true)  q = q.Where(l => l.IsInsidePremise);

        var total = await q.CountAsync();
        var items = await q.OrderByDescending(l => l.EntryTime).Skip((page - 1) * pageSize).Take(pageSize)
            .Select(l => new VisitorLogDto(l.LogId, l.Visitor.FullName, l.Visitor.PhoneNumber,
                l.HostFlat.FlatCode, l.Purpose, l.VisitorType, l.EntryTime, l.ExitTime, l.IsInsidePremise, l.VehicleNumber))
            .ToListAsync();
        return new PagedResult<VisitorLogDto>(items, total, page, pageSize);
    }

    public async Task<VisitorLogDto> LogEntryAsync(LogVisitorRequest req, int guardUserId)
    {
        var visitor = await db.Visitors.FirstOrDefaultAsync(v => v.PhoneNumber == req.PhoneNumber)
            ?? new Visitor { FullName = req.FullName, PhoneNumber = req.PhoneNumber };
        if (visitor.VisitorId == 0) db.Visitors.Add(visitor);
        if (visitor.IsBlacklisted) throw new InvalidOperationException("Visitor is blacklisted.");

        VisitorPass? pass = null;
        if (!string.IsNullOrEmpty(req.PassCode))
            pass = await db.VisitorPasses.FirstOrDefaultAsync(p => p.PassCode == req.PassCode && !p.IsUsed && p.ValidTo > DateTime.UtcNow);

        await db.SaveChangesAsync();

        var log = new VisitorLog
        {
            VisitorId = visitor.VisitorId, PassId = pass?.PassId,
            HostFlatId = req.HostFlatId, Purpose = req.Purpose,
            VisitorType = req.VisitorType, VehicleNumber = req.VehicleNumber,
            LoggedByUserId = guardUserId
        };
        db.VisitorLogs.Add(log);
        if (pass != null) pass.IsUsed = true;
        await db.SaveChangesAsync();

        var flat = await db.Flats.Include(f => f.Building).FirstAsync(f => f.FlatId == req.HostFlatId);
        return new VisitorLogDto(log.LogId, visitor.FullName, visitor.PhoneNumber, flat.FlatCode,
            log.Purpose, log.VisitorType, log.EntryTime, null, true, log.VehicleNumber);
    }

    public async Task LogExitAsync(int logId)
    {
        var log = await db.VisitorLogs.FindAsync(logId) ?? throw new KeyNotFoundException("Log not found.");
        log.ExitTime = DateTime.UtcNow;
        log.IsInsidePremise = false;
        await db.SaveChangesAsync();
    }

    public async Task<VisitorPassDto> CreatePassAsync(CreateVisitorPassRequest req, int residentUserId)
    {
        var resident = await db.Residents.Include(r => r.Flat)
            .FirstOrDefaultAsync(r => r.UserId == residentUserId && r.IsCurrentResident)
            ?? throw new KeyNotFoundException("Resident not found.");

        var visitor = await db.Visitors.FirstOrDefaultAsync(v => v.PhoneNumber == req.VisitorPhone)
            ?? new Visitor { FullName = req.VisitorName, PhoneNumber = req.VisitorPhone };
        if (visitor.VisitorId == 0) db.Visitors.Add(visitor);
        await db.SaveChangesAsync();

        var pass = new VisitorPass
        {
            VisitorId = visitor.VisitorId, HostFlatId = resident.FlatId, HostResidentId = resident.ResidentId,
            Purpose = req.Purpose, ValidFrom = req.ValidFrom, ValidTo = req.ValidTo,
            PassCode = $"VPS-{Random.Shared.Next(100000, 999999)}"
        };
        db.VisitorPasses.Add(pass);
        await db.SaveChangesAsync();

        return new VisitorPassDto(pass.PassId, visitor.FullName, resident.Flat.FlatCode, pass.PassCode, pass.ValidFrom, pass.ValidTo, false);
    }

    public async Task<List<VisitorPassDto>> GetPassesAsync(int residentId) =>
        await db.VisitorPasses.Include(p => p.Visitor).Include(p => p.HostFlat)
            .Where(p => p.HostResidentId == residentId).OrderByDescending(p => p.CreatedAt)
            .Select(p => new VisitorPassDto(p.PassId, p.Visitor.FullName, p.HostFlat.FlatCode, p.PassCode, p.ValidFrom, p.ValidTo, p.IsUsed))
            .ToListAsync();
}

public interface INoticeService
{
    Task<List<NoticeDto>> GetNoticesAsync(string? scope, int? buildingId);
    Task<NoticeDto> CreateNoticeAsync(CreateNoticeRequest request, int userId);
    Task DeleteNoticeAsync(int noticeId);
}

public class NoticeService(AppDbContext db) : INoticeService
{
    public async Task<List<NoticeDto>> GetNoticesAsync(string? scope, int? buildingId) =>
        await db.Notices.Include(n => n.CreatedByUser)
            .Where(n => n.IsActive &&
                (string.IsNullOrEmpty(scope) || n.TargetScope == scope) &&
                (!buildingId.HasValue || n.TargetBuildingId == buildingId || n.TargetScope == "Society"))
            .OrderByDescending(n => n.CreatedAt)
            .Select(n => new NoticeDto(n.NoticeId, n.Title, n.Content, n.Category, n.TargetScope, n.CreatedAt, n.CreatedByUser.FullName, n.IsActive))
            .ToListAsync();

    public async Task<NoticeDto> CreateNoticeAsync(CreateNoticeRequest req, int userId)
    {
        var notice = new Notice
        {
            Title = req.Title, Content = req.Content, Category = req.Category,
            TargetScope = req.TargetScope, TargetPhaseId = req.TargetPhaseId,
            TargetBuildingId = req.TargetBuildingId, SendPush = req.SendPush,
            SendSMS = req.SendSMS, SendEmail = req.SendEmail,
            ExpiresAt = req.ExpiresAt, PublishedAt = DateTime.UtcNow, CreatedBy = userId
        };
        db.Notices.Add(notice);
        await db.SaveChangesAsync();
        return (await GetNoticesAsync(null, null)).First(n => n.NoticeId == notice.NoticeId);
    }

    public async Task DeleteNoticeAsync(int noticeId)
    {
        var n = await db.Notices.FindAsync(noticeId) ?? throw new KeyNotFoundException("Notice not found.");
        n.IsActive = false;
        await db.SaveChangesAsync();
    }
}

public interface IAmenityService
{
    Task<List<AmenityDto>> GetAmenitiesAsync(int? buildingId);
    Task<List<BookingDto>> GetBookingsAsync(int? amenityId, int? flatId, DateTime? date);
    Task<BookingDto> CreateBookingAsync(CreateBookingRequest request);
    Task CancelBookingAsync(int bookingId, int userId);
}

public class AmenityService(AppDbContext db) : IAmenityService
{
    public async Task<List<AmenityDto>> GetAmenitiesAsync(int? buildingId) =>
        await db.Amenities.Include(a => a.AmenityType)
            .Where(a => a.IsActive && (!buildingId.HasValue || a.BuildingId == buildingId || a.BuildingId == null))
            .Select(a => new AmenityDto(a.AmenityId, a.Name, a.AmenityType.Name, a.AmenityType.BookingFeePerSlot,
                a.AmenityType.SlotDurationMinutes, a.IsActive, a.BuildingId))
            .ToListAsync();

    public async Task<List<BookingDto>> GetBookingsAsync(int? amenityId, int? flatId, DateTime? date) =>
        await db.AmenityBookings.Include(b => b.Amenity).Include(b => b.Flat)
            .Where(b => b.Status != "Cancelled" &&
                (!amenityId.HasValue || b.AmenityId == amenityId) &&
                (!flatId.HasValue    || b.FlatId == flatId) &&
                (!date.HasValue      || b.BookingDate == DateOnly.FromDateTime(date.Value)))
            .OrderBy(b => b.BookingDate).ThenBy(b => b.SlotStart)
            .Select(b => new BookingDto(b.BookingId, b.Amenity.Name, b.Flat.FlatCode,
                b.BookingDate, b.SlotStart.ToString(), b.SlotEnd.ToString(), b.Status, b.AmountCharged))
            .ToListAsync();

    public async Task<BookingDto> CreateBookingAsync(CreateBookingRequest req)
    {
        var existing = await db.AmenityBookings.AnyAsync(b =>
            b.AmenityId == req.AmenityId && b.BookingDate == req.BookingDate &&
            b.SlotStart == req.SlotStart && b.Status != "Cancelled");
        if (existing) throw new InvalidOperationException("Slot is already booked.");

        var amenity = await db.Amenities.Include(a => a.AmenityType).FirstAsync(a => a.AmenityId == req.AmenityId);
        var booking = new AmenityBooking
        {
            AmenityId = req.AmenityId, FlatId = req.FlatId, ResidentId = req.ResidentId,
            BookingDate = req.BookingDate, SlotStart = req.SlotStart, SlotEnd = req.SlotEnd,
            AmountCharged = amenity.AmenityType.BookingFeePerSlot, Notes = req.Notes
        };
        db.AmenityBookings.Add(booking);
        await db.SaveChangesAsync();

        var flat = await db.Flats.FindAsync(req.FlatId);
        return new BookingDto(booking.BookingId, amenity.Name, flat!.FlatCode,
            req.BookingDate, req.SlotStart.ToString(), req.SlotEnd.ToString(), "Confirmed", booking.AmountCharged);
    }

    public async Task CancelBookingAsync(int bookingId, int userId)
    {
        var b = await db.AmenityBookings.FindAsync(bookingId) ?? throw new KeyNotFoundException("Booking not found.");
        b.Status = "Cancelled"; b.CancelledAt = DateTime.UtcNow; b.CancelledBy = userId;
        await db.SaveChangesAsync();
    }
}

public interface IStaffService
{
    Task<List<StaffDto>> GetStaffAsync(int? buildingId, string? role);
    Task<StaffDto> CreateStaffAsync(CreateStaffRequest request);
    Task<List<AttendanceDto>> GetAttendanceAsync(int? staffId, DateTime? date);
    Task MarkAttendanceAsync(MarkAttendanceRequest request);
    Task<List<VendorDto>> GetVendorsAsync();
    Task<VendorDto> CreateVendorAsync(CreateVendorRequest request);
    Task<List<WorkOrderDto>> GetWorkOrdersAsync(string? status);
    Task<WorkOrderDto> CreateWorkOrderAsync(CreateWorkOrderRequest request, int userId);
    Task UpdateWorkOrderStatusAsync(int workOrderId, string status, decimal? actualCost);
}

public class StaffService(AppDbContext db) : IStaffService
{
    public async Task<List<StaffDto>> GetStaffAsync(int? buildingId, string? role) =>
        await db.Staff.Include(s => s.User).Include(s => s.Building)
            .Where(s => s.IsActive &&
                (!buildingId.HasValue || s.BuildingId == buildingId) &&
                (string.IsNullOrEmpty(role) || s.StaffRole == role))
            .Select(s => new StaffDto(s.StaffId, s.User.FullName, s.User.PhoneNumber, s.StaffRole,
                s.Building != null ? s.Building.BuildingCode : null, s.IsActive, s.JoiningDate))
            .ToListAsync();

    public async Task<StaffDto> CreateStaffAsync(CreateStaffRequest req)
    {
        var staffRole = await db.Roles.FirstAsync(r => r.RoleName == "MaintenanceStaff");
        var user = new User { FullName = req.FullName, PhoneNumber = req.PhoneNumber, RoleId = staffRole.RoleId,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(req.PhoneNumber.Substring(req.PhoneNumber.Length - 4)) };
        db.Users.Add(user);
        await db.SaveChangesAsync();

        var staff = new Staff { UserId = user.UserId, StaffRole = req.StaffRole, BuildingId = req.BuildingId,
            MonthlySalary = req.MonthlySalary, JoiningDate = req.JoiningDate, GateAssigned = req.GateAssigned };
        db.Staff.Add(staff);
        await db.SaveChangesAsync();

        return new StaffDto(staff.StaffId, user.FullName, user.PhoneNumber, staff.StaffRole,
            null, true, staff.JoiningDate);
    }

    public async Task<List<AttendanceDto>> GetAttendanceAsync(int? staffId, DateTime? date) =>
        await db.StaffAttendances.Include(a => a.Staff).ThenInclude(s => s.User)
            .Where(a => (!staffId.HasValue || a.StaffId == staffId) &&
                        (!date.HasValue    || a.AttendanceDate == date.Value.Date))
            .OrderByDescending(a => a.AttendanceDate)
            .Select(a => new AttendanceDto(a.AttendanceId, a.Staff.User.FullName, a.AttendanceDate, a.CheckIn, a.CheckOut, a.Status))
            .ToListAsync();

    public async Task MarkAttendanceAsync(MarkAttendanceRequest req)
    {
        var existing = await db.StaffAttendances.FirstOrDefaultAsync(a => a.StaffId == req.StaffId && a.AttendanceDate == DateTime.Today);
        if (existing != null)
        {
            existing.CheckOut = req.CheckOut; existing.Status = req.Status;
        }
        else
        {
            db.StaffAttendances.Add(new StaffAttendance { StaffId = req.StaffId, AttendanceDate = DateTime.Today,
                CheckIn = req.CheckIn, Status = req.Status });
        }
        await db.SaveChangesAsync();
    }

    public async Task<List<VendorDto>> GetVendorsAsync() =>
        await db.Vendors.Where(v => v.IsActive)
            .Select(v => new VendorDto(v.VendorId, v.VendorName, v.ServiceType, v.ContactPerson, v.PhoneNumber, v.IsActive, v.ContractEnd))
            .ToListAsync();

    public async Task<VendorDto> CreateVendorAsync(CreateVendorRequest req)
    {
        var vendor = new Vendor { VendorName = req.VendorName, ServiceType = req.ServiceType, ContactPerson = req.ContactPerson,
            PhoneNumber = req.PhoneNumber, Email = req.Email, ContractStart = req.ContractStart,
            ContractEnd = req.ContractEnd, AMCAmount = req.AMCAmount };
        db.Vendors.Add(vendor);
        await db.SaveChangesAsync();
        return new VendorDto(vendor.VendorId, vendor.VendorName, vendor.ServiceType, vendor.ContactPerson, vendor.PhoneNumber, true, vendor.ContractEnd);
    }

    public async Task<List<WorkOrderDto>> GetWorkOrdersAsync(string? status) =>
        await db.WorkOrders.Include(w => w.Vendor).Include(w => w.Staff).ThenInclude(s => s!.User)
            .Where(w => string.IsNullOrEmpty(status) || w.Status == status)
            .OrderByDescending(w => w.CreatedAt)
            .Select(w => new WorkOrderDto(w.WorkOrderId, w.Title, w.Status,
                w.Vendor != null ? w.Vendor.VendorName : null,
                w.Staff  != null ? w.Staff.User.FullName : null,
                w.ScheduledDate, w.EstimatedCost, w.ActualCost))
            .ToListAsync();

    public async Task<WorkOrderDto> CreateWorkOrderAsync(CreateWorkOrderRequest req, int userId)
    {
        var wo = new WorkOrder { Title = req.Title, Description = req.Description, ComplaintId = req.ComplaintId,
            VendorId = req.VendorId, StaffId = req.StaffId, ScheduledDate = req.ScheduledDate,
            EstimatedCost = req.EstimatedCost, CreatedBy = userId };
        db.WorkOrders.Add(wo);
        await db.SaveChangesAsync();
        return (await GetWorkOrdersAsync(null)).First(w => w.WorkOrderId == wo.WorkOrderId);
    }

    public async Task UpdateWorkOrderStatusAsync(int workOrderId, string status, decimal? actualCost)
    {
        var wo = await db.WorkOrders.FindAsync(workOrderId) ?? throw new KeyNotFoundException("Work order not found.");
        wo.Status = status;
        if (actualCost.HasValue) wo.ActualCost = actualCost;
        if (status == "Completed") wo.CompletedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();
    }
}

public interface IMeetingService
{
    Task<List<MeetingDto>> GetMeetingsAsync();
    Task<MeetingDto> CreateMeetingAsync(CreateMeetingRequest request, int userId);
    Task<List<PollDto>> GetPollsAsync();
    Task<PollDto> CreatePollAsync(CreatePollRequest request, int userId);
    Task<PollDto> CastVoteAsync(CastVoteRequest request, int userId);
}

public class MeetingService(AppDbContext db) : IMeetingService
{
    public async Task<List<MeetingDto>> GetMeetingsAsync() =>
        await db.Meetings.Include(m => m.Agendas).OrderByDescending(m => m.ScheduledAt)
            .Select(m => new MeetingDto(m.MeetingId, m.Title, m.MeetingType, m.ScheduledAt, m.Venue, m.Status, m.Agendas.Count))
            .ToListAsync();

    public async Task<MeetingDto> CreateMeetingAsync(CreateMeetingRequest req, int userId)
    {
        var meeting = new Meeting { Title = req.Title, MeetingType = req.MeetingType,
            ScheduledAt = req.ScheduledAt, Venue = req.Venue, CreatedBy = userId };
        db.Meetings.Add(meeting);
        await db.SaveChangesAsync();

        for (int i = 0; i < req.AgendaItems.Count; i++)
            db.MeetingAgendas.Add(new MeetingAgenda { MeetingId = meeting.MeetingId, ItemOrder = i + 1, AgendaItem = req.AgendaItems[i] });
        await db.SaveChangesAsync();

        return new MeetingDto(meeting.MeetingId, meeting.Title, meeting.MeetingType, meeting.ScheduledAt, meeting.Venue, meeting.Status, req.AgendaItems.Count);
    }

    public async Task<List<PollDto>> GetPollsAsync()
    {
        var polls = await db.Polls.Include(p => p.Options).Include(p => p.Votes).OrderByDescending(p => p.CreatedAt).ToListAsync();
        return polls.Select(p =>
        {
            var total = p.Votes.Count;
            var options = p.Options.Select(o =>
            {
                var count = p.Votes.Count(v => v.OptionId == o.OptionId);
                return new PollOptionResultDto(o.OptionId, o.OptionText, count, total > 0 ? Math.Round((double)count / total * 100, 1) : 0);
            }).ToList();
            return new PollDto(p.PollId, p.Question, p.Status, p.OpenAt, p.CloseAt, total, options);
        }).ToList();
    }

    public async Task<PollDto> CreatePollAsync(CreatePollRequest req, int userId)
    {
        var poll = new Poll { Question = req.Question, TargetScope = req.TargetScope,
            CloseAt = req.CloseAt, MeetingId = req.MeetingId, RequiredQuorum = req.RequiredQuorum, CreatedBy = userId };
        db.Polls.Add(poll);
        await db.SaveChangesAsync();

        for (int i = 0; i < req.Options.Count; i++)
            db.PollOptions.Add(new PollOption { PollId = poll.PollId, OptionText = req.Options[i], DisplayOrder = i });
        await db.SaveChangesAsync();

        return (await GetPollsAsync()).First(p => p.PollId == poll.PollId);
    }

    public async Task<PollDto> CastVoteAsync(CastVoteRequest req, int userId)
    {
        if (await db.PollVotes.AnyAsync(v => v.PollId == req.PollId && v.FlatId == req.FlatId))
            throw new InvalidOperationException("This flat has already voted.");

        db.PollVotes.Add(new PollVote { PollId = req.PollId, OptionId = req.OptionId, FlatId = req.FlatId, VotedByUserId = userId });
        await db.SaveChangesAsync();
        return (await GetPollsAsync()).First(p => p.PollId == req.PollId);
    }
}

public interface IDocumentService
{
    Task<List<DocumentDto>> GetDocumentsAsync(int? categoryId, string? scope);
    Task<DocumentDto> UploadDocumentAsync(IFormFile file, string title, int categoryId, string scope, int userId, int? phaseId, int? buildingId);
    Task DeleteDocumentAsync(int documentId);
}

public class DocumentService(AppDbContext db, IConfiguration config) : IDocumentService
{
    public async Task<List<DocumentDto>> GetDocumentsAsync(int? categoryId, string? scope) =>
        await db.Documents.Include(d => d.Category).Include(d => d.UploadedByUser)
            .Where(d => d.IsActive && (!categoryId.HasValue || d.CategoryId == categoryId) &&
                (string.IsNullOrEmpty(scope) || d.TargetScope == scope))
            .OrderByDescending(d => d.UploadedAt)
            .Select(d => new DocumentDto(d.DocumentId, d.Title, d.FileName, d.Category.CategoryName,
                d.TargetScope, d.FileSizeBytes, d.UploadedAt, d.UploadedByUser.FullName))
            .ToListAsync();

    public async Task<DocumentDto> UploadDocumentAsync(IFormFile file, string title, int categoryId, string scope, int userId, int? phaseId, int? buildingId)
    {
        var basePath = config["FileStorage:BasePath"] ?? "C:\\SocietyProFiles";
        Directory.CreateDirectory(basePath);

        var fileName = $"{Guid.NewGuid()}_{file.FileName}";
        var filePath = Path.Combine(basePath, fileName);

        using (var stream = File.Create(filePath))
            await file.CopyToAsync(stream);

        var doc = new Document
        {
            CategoryId = categoryId, Title = title, FileName = file.FileName,
            FilePath = filePath, FileSizeBytes = file.Length, MimeType = file.ContentType,
            TargetScope = scope, PhaseId = phaseId, BuildingId = buildingId, UploadedBy = userId
        };
        db.Documents.Add(doc);
        await db.SaveChangesAsync();

        var category = await db.DocumentCategories.FindAsync(categoryId);
        var user     = await db.Users.FindAsync(userId);
        return new DocumentDto(doc.DocumentId, doc.Title, doc.FileName, category!.CategoryName, scope, doc.FileSizeBytes, doc.UploadedAt, user!.FullName);
    }

    public async Task DeleteDocumentAsync(int documentId)
    {
        var doc = await db.Documents.FindAsync(documentId) ?? throw new KeyNotFoundException("Document not found.");
        doc.IsActive = false;
        await db.SaveChangesAsync();
    }
}

public interface IAuditService
{
    Task LogAsync(int? userId, string action, string? entityType, int? entityId, string? oldValues, string? newValues, string? ip);
}

public class AuditService(AppDbContext db) : IAuditService
{
    public async Task LogAsync(int? userId, string action, string? entityType, int? entityId, string? oldValues, string? newValues, string? ip)
    {
        db.AuditLogs.Add(new AuditLog { UserId = userId, Action = action, EntityType = entityType,
            EntityId = entityId, OldValues = oldValues, NewValues = newValues, IPAddress = ip });
        await db.SaveChangesAsync();
    }
}
