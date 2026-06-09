using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SocietyPro.API.Data;
using SocietyPro.API.DTOs;
using SocietyPro.API.Services;
using System.Security.Claims;

namespace SocietyPro.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SettingsController(ISocietySettingsService settingsService) : ControllerBase
{
    private string CurrentUserName => User.FindFirst(ClaimTypes.Name)?.Value ?? "System";

    [HttpGet]
    [AllowAnonymous]
    public async Task<IActionResult> Get() => Ok(await settingsService.GetAsync());

    [HttpPut]
    [Authorize(Roles = "SuperAdmin,CommitteeAdmin")]
    public async Task<IActionResult> Update([FromBody] UpdateSocietySettingsRequest request) =>
        Ok(await settingsService.UpdateAsync(request, CurrentUserName));
}



[ApiController]
[Route("api/[controller]")]
public class AuthController(IAuthService authService) : ControllerBase
{
    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest request)
    {
        var result = await authService.LoginAsync(request);
        return Ok(result);
    }

    [HttpPost("refresh")]
    public async Task<IActionResult> Refresh([FromBody] RefreshTokenRequest request)
    {
        var result = await authService.RefreshTokenAsync(request.RefreshToken);
        return Ok(result);
    }

    [HttpPost("logout")]
    [Authorize]
    public async Task<IActionResult> Logout([FromBody] RefreshTokenRequest request)
    {
        await authService.RevokeTokenAsync(request.RefreshToken);
        return NoContent();
    }

    [HttpGet("me")]
    [Authorize]
    public IActionResult Me()
    {
        var userId      = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        var fullName    = User.FindFirst(ClaimTypes.Name)?.Value;
        var role        = User.FindFirst(ClaimTypes.Role)?.Value;
        var phaseId     = User.FindFirst("phaseId")?.Value;
        var permissions = User.FindFirst("permissions")?.Value?.Split(',').ToList() ?? [];
        return Ok(new { userId, fullName, role, phaseId, permissions });
    }
}

// ─── Administration ───────────────────────────────────────────

[ApiController]
[Route("api/admin")]
[Authorize(Roles = "SuperAdmin")]
public class AdminController(IUserAdminService adminService) : ControllerBase
{
    [HttpGet("users")]
    public async Task<IActionResult> GetUsers() => Ok(await adminService.GetUsersAsync());

    [HttpGet("users/{id:int}")]
    public async Task<IActionResult> GetUser(int id) => Ok(await adminService.GetUserAsync(id));

    [HttpPost("users")]
    public async Task<IActionResult> CreateUser([FromBody] CreateUserRequest req) =>
        Ok(await adminService.CreateUserAsync(req));

    [HttpPut("users/{id:int}")]
    public async Task<IActionResult> UpdateUser(int id, [FromBody] UpdateUserRequest req) =>
        Ok(await adminService.UpdateUserAsync(id, req));

    [HttpDelete("users/{id:int}")]
    public async Task<IActionResult> DeleteUser(int id) { await adminService.DeleteUserAsync(id); return NoContent(); }

    [HttpGet("menus")]
    public async Task<IActionResult> GetMenus() => Ok(await adminService.GetMenusAsync());

    [HttpGet("role-permissions")]
    public async Task<IActionResult> GetAllRolePermissions() => Ok(await adminService.GetAllRolePermissionsAsync());

    [HttpGet("role-permissions/{roleId:int}")]
    public async Task<IActionResult> GetRolePermissions(int roleId) => Ok(await adminService.GetRolePermissionsAsync(roleId));

    [HttpPut("role-permissions")]
    public async Task<IActionResult> UpdateRolePermissions([FromBody] UpdateRolePermissionsRequest req)
    {
        await adminService.UpdateRolePermissionsAsync(req);
        return Ok(await adminService.GetRolePermissionsAsync(req.RoleId));
    }

    [HttpGet("phases")]
    public async Task<IActionResult> GetPhases() => Ok(await adminService.GetPhasesAsync());

    [HttpGet("roles")]
    public async Task<IActionResult> GetRoles() => Ok((await adminService.GetRolesAsync()).Select(r => new { r.Item1, r.Item2 }));
}

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class PropertyController(IPropertyService propertyService) : ControllerBase
{
    [HttpGet("phases")]
    public async Task<IActionResult> GetPhases() => Ok(await propertyService.GetPhasesAsync());

    [HttpPost("phases")]
    [Authorize(Roles = "SuperAdmin")]
    public async Task<IActionResult> CreatePhase([FromBody] CreatePhaseRequest request) =>
        Ok(await propertyService.CreatePhaseAsync(request));

    [HttpPut("phases/{phaseId}")]
    [Authorize(Roles = "SuperAdmin")]
    public async Task<IActionResult> UpdatePhase(int phaseId, [FromBody] UpdatePhaseRequest request) =>
        Ok(await propertyService.UpdatePhaseAsync(phaseId, request));

    [HttpGet("buildings")]
    public async Task<IActionResult> GetBuildings([FromQuery] int? phaseId) =>
        Ok(await propertyService.GetBuildingsAsync(phaseId));

    [HttpPost("buildings")]
    [Authorize(Roles = "SuperAdmin,CommitteeAdmin")]
    public async Task<IActionResult> CreateBuilding([FromBody] CreateBuildingRequest request) =>
        Ok(await propertyService.CreateBuildingAsync(request));

    [HttpPut("buildings/{buildingId}")]
    [Authorize(Roles = "SuperAdmin,CommitteeAdmin")]
    public async Task<IActionResult> UpdateBuilding(int buildingId, [FromBody] UpdateBuildingRequest request) =>
        Ok(await propertyService.UpdateBuildingAsync(buildingId, request));

    [HttpGet("buildings/{buildingId}/floors")]
    public async Task<IActionResult> GetFloors(int buildingId) =>
        Ok(await propertyService.GetFloorsAsync(buildingId));

    [HttpPost("floors")]
    [Authorize(Roles = "SuperAdmin,CommitteeAdmin,BuildingAdmin")]
    public async Task<IActionResult> AddFloor([FromBody] CreateFloorRequest request) =>
        Ok(await propertyService.AddFloorAsync(request));

    [HttpDelete("floors/{floorId}")]
    [Authorize(Roles = "SuperAdmin,CommitteeAdmin")]
    public async Task<IActionResult> DeleteFloor(int floorId)
    {
        await propertyService.DeleteFloorAsync(floorId);
        return NoContent();
    }

    [HttpGet("flat-types")]
    public async Task<IActionResult> GetFlatTypes() => Ok(await propertyService.GetFlatTypesAsync());

    [HttpGet("flats")]
    public async Task<IActionResult> GetFlats(
        [FromQuery] int? buildingId, [FromQuery] int? floorId,
        [FromQuery] string? occupancyStatus, [FromQuery] int page = 1, [FromQuery] int pageSize = 50)
        => Ok(await propertyService.GetFlatsAsync(buildingId, floorId, occupancyStatus, page, pageSize));

    [HttpGet("flats/{flatId}")]
    public async Task<IActionResult> GetFlat(int flatId) =>
        Ok(await propertyService.GetFlatByIdAsync(flatId));

    [HttpPost("flats")]
    [Authorize(Roles = "SuperAdmin,CommitteeAdmin,BuildingAdmin")]
    public async Task<IActionResult> AddFlat([FromBody] CreateFlatRequest request) =>
        Ok(await propertyService.AddFlatAsync(request));

    [HttpPut("flats/{flatId}")]
    [Authorize(Roles = "SuperAdmin,CommitteeAdmin,BuildingAdmin")]
    public async Task<IActionResult> UpdateFlat(int flatId, [FromBody] UpdateFlatRequest request) =>
        Ok(await propertyService.UpdateFlatAsync(flatId, request));

    [HttpDelete("flats/{flatId}")]
    [Authorize(Roles = "SuperAdmin,CommitteeAdmin,BuildingAdmin")]
    public async Task<IActionResult> DeleteFlat(int flatId)
    {
        await propertyService.DeleteFlatAsync(flatId);
        return NoContent();
    }

    [Authorize(Roles = "SuperAdmin,CommitteeAdmin,BuildingAdmin")]
    [HttpPut("floors/{floorId}/reorder")]
    public async Task<IActionResult> ReorderFlats(int floorId, [FromBody] List<FlatReorderItem> items) =>
        Ok(await propertyService.ReorderFlatsAsync(floorId, items));

    [HttpGet("maintenance-rates")]
    public async Task<IActionResult> GetMaintenanceRates() =>
        Ok(await propertyService.GetMaintenanceRatesAsync());

    [HttpPost("maintenance-rates")]
    [Authorize(Roles = "SuperAdmin,CommitteeAdmin")]
    public async Task<IActionResult> CreateMaintenanceRate([FromBody] SaveMaintenanceRateRequest request) =>
        Ok(await propertyService.SaveMaintenanceRateAsync(null, request));

    [HttpPut("maintenance-rates/{rateId}")]
    [Authorize(Roles = "SuperAdmin,CommitteeAdmin")]
    public async Task<IActionResult> UpdateMaintenanceRate(int rateId, [FromBody] SaveMaintenanceRateRequest request) =>
        Ok(await propertyService.SaveMaintenanceRateAsync(rateId, request));

    [HttpDelete("maintenance-rates/{rateId}")]
    [Authorize(Roles = "SuperAdmin,CommitteeAdmin")]
    public async Task<IActionResult> DeleteMaintenanceRate(int rateId)
    {
        await propertyService.DeleteMaintenanceRateAsync(rateId);
        return NoContent();
    }
}

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ResidentsController(IResidentService residentService) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetResidents(
        [FromQuery] int? flatId, [FromQuery] int? buildingId, [FromQuery] int? phaseId,
        [FromQuery] string? residentType, [FromQuery] string? search,
        [FromQuery] bool includeHistory = false,
        [FromQuery] int page = 1, [FromQuery] int pageSize = 20)
        => Ok(await residentService.GetResidentsAsync(flatId, buildingId, phaseId, residentType, search, includeHistory, page, pageSize));

    [HttpGet("{residentId}")]
    public async Task<IActionResult> GetResident(int residentId) =>
        Ok(await residentService.GetResidentByIdAsync(residentId));

    [HttpGet("flat/{flatId}/history")]
    public async Task<IActionResult> GetFlatHistory(int flatId) =>
        Ok(await residentService.GetFlatHistoryAsync(flatId));

    [HttpPost]
    [Authorize(Roles = "SuperAdmin,CommitteeAdmin,BuildingAdmin")]
    public async Task<IActionResult> CreateResident([FromBody] CreateResidentRequest request) =>
        Ok(await residentService.CreateResidentAsync(request));

    [HttpPut("{residentId}")]
    [Authorize(Roles = "SuperAdmin,CommitteeAdmin,BuildingAdmin")]
    public async Task<IActionResult> UpdateResident(int residentId, [FromBody] UpdateResidentRequest request) =>
        Ok(await residentService.UpdateResidentAsync(residentId, request));

    [HttpPost("{residentId}/moveout")]
    [Authorize(Roles = "SuperAdmin,CommitteeAdmin,BuildingAdmin")]
    public async Task<IActionResult> MoveOut(int residentId, [FromQuery] DateTime moveOutDate, [FromQuery] string? reason)
    {
        await residentService.MoveOutAsync(residentId, moveOutDate, reason);
        return NoContent();
    }

    [HttpGet("{residentId}/vehicles")]
    public async Task<IActionResult> GetVehicles(int residentId) =>
        Ok(await residentService.GetVehiclesAsync(residentId));

    [HttpPost("vehicles")]
    public async Task<IActionResult> AddVehicle([FromBody] AddVehicleRequest request) =>
        Ok(await residentService.AddVehicleAsync(request));

    [HttpDelete("vehicles/{vehicleId}")]
    public async Task<IActionResult> RemoveVehicle(int vehicleId)
    {
        await residentService.RemoveVehicleAsync(vehicleId);
        return NoContent();
    }

    [HttpGet("{residentId}/documents")]
    public async Task<IActionResult> GetDocuments(int residentId) =>
        Ok(await residentService.GetDocumentsAsync(residentId));

    [HttpPost("{residentId}/documents")]
    [Authorize(Roles = "SuperAdmin,CommitteeAdmin,BuildingAdmin")]
    public async Task<IActionResult> AddDocument(int residentId, [FromBody] AddDocumentRequest request) =>
        Ok(await residentService.AddDocumentAsync(residentId, request));

    [HttpDelete("documents/{documentId}")]
    [Authorize(Roles = "SuperAdmin,CommitteeAdmin,BuildingAdmin")]
    public async Task<IActionResult> RemoveDocument(int documentId)
    {
        await residentService.RemoveDocumentAsync(documentId);
        return NoContent();
    }
}

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class FinancialController(IFinancialService financialService) : ControllerBase
{
    private int CurrentUserId => int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);

    [HttpGet("bills")]
    public async Task<IActionResult> GetBills(
        [FromQuery] int? flatId, [FromQuery] int? buildingId,
        [FromQuery] string? status, [FromQuery] string? month,
        [FromQuery] int page = 1, [FromQuery] int pageSize = 50)
        => Ok(await financialService.GetBillsAsync(flatId, buildingId, status, month, page, pageSize));

    [HttpPost("bills/generate")]
    [Authorize(Roles = "SuperAdmin,CommitteeAdmin,Accountant")]
    public async Task<IActionResult> GenerateBills([FromBody] GenerateBillsRequest request) =>
        Ok(await financialService.GenerateBillsAsync(request));

    [HttpPost("payments")]
    [Authorize(Roles = "SuperAdmin,CommitteeAdmin,Accountant,Owner,Tenant")]
    public async Task<IActionResult> RecordPayment([FromBody] RecordPaymentRequest request) =>
        Ok(await financialService.RecordPaymentAsync(request, CurrentUserId));

    [HttpGet("payments")]
    public async Task<IActionResult> GetPayments([FromQuery] int? flatId, [FromQuery] string? month) =>
        Ok(await financialService.GetPaymentsAsync(flatId, month));

    [HttpGet("summary")]
    public async Task<IActionResult> GetSummary([FromQuery] int? buildingId, [FromQuery] string? month) =>
        Ok(await financialService.GetSummaryAsync(buildingId, month));

    [HttpGet("expenses")]
    public async Task<IActionResult> GetExpenses() => Ok(await financialService.GetExpensesAsync());

    [HttpPost("expenses")]
    [Authorize(Roles = "SuperAdmin,CommitteeAdmin,Accountant")]
    public async Task<IActionResult> AddExpense([FromBody] CreateExpenseRequest request) =>
        Ok(await financialService.AddExpenseAsync(request, CurrentUserId));
}

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ComplaintsController(IComplaintService complaintService) : ControllerBase
{
    private int CurrentUserId => int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);

    [HttpGet]
    public async Task<IActionResult> GetComplaints(
        [FromQuery] string? status, [FromQuery] string? priority, [FromQuery] int? buildingId,
        [FromQuery] int? userId, [FromQuery] int page = 1, [FromQuery] int pageSize = 20)
        => Ok(await complaintService.GetComplaintsAsync(status, priority, buildingId, userId, page, pageSize));

    [HttpGet("{id}")]
    public async Task<IActionResult> GetComplaint(int id) => Ok(await complaintService.GetByIdAsync(id));

    [HttpPost]
    public async Task<IActionResult> CreateComplaint([FromBody] CreateComplaintRequest request) =>
        Ok(await complaintService.CreateAsync(request, CurrentUserId));

    [HttpPut("{id}")]
    [Authorize(Roles = "SuperAdmin,CommitteeAdmin,BuildingAdmin,MaintenanceStaff")]
    public async Task<IActionResult> UpdateComplaint(int id, [FromBody] UpdateComplaintRequest request) =>
        Ok(await complaintService.UpdateAsync(id, request));

    [HttpGet("{id}/comments")]
    public async Task<IActionResult> GetComments(int id) => Ok(await complaintService.GetCommentsAsync(id));

    [HttpPost("{id}/comments")]
    public async Task<IActionResult> AddComment(int id, [FromBody] AddCommentRequest request)
    {
        await complaintService.AddCommentAsync(id, CurrentUserId, request.Comment);
        return NoContent();
    }
}

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class VisitorsController(IVisitorService visitorService) : ControllerBase
{
    private int CurrentUserId => int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);

    [HttpGet("logs")]
    public async Task<IActionResult> GetLogs(
        [FromQuery] int? flatId, [FromQuery] int? buildingId,
        [FromQuery] bool? insideOnly, [FromQuery] int page = 1, [FromQuery] int pageSize = 50)
        => Ok(await visitorService.GetLogsAsync(flatId, buildingId, insideOnly, page, pageSize));

    [HttpPost("entry")]
    [Authorize(Roles = "SuperAdmin,SecurityGuard")]
    public async Task<IActionResult> LogEntry([FromBody] LogVisitorRequest request) =>
        Ok(await visitorService.LogEntryAsync(request, CurrentUserId));

    [HttpPost("exit/{logId}")]
    [Authorize(Roles = "SuperAdmin,SecurityGuard")]
    public async Task<IActionResult> LogExit(int logId)
    {
        await visitorService.LogExitAsync(logId);
        return NoContent();
    }

    [HttpPost("passes")]
    [Authorize(Roles = "Owner,Tenant")]
    public async Task<IActionResult> CreatePass([FromBody] CreateVisitorPassRequest request) =>
        Ok(await visitorService.CreatePassAsync(request, CurrentUserId));

    [HttpGet("passes/{residentId}")]
    public async Task<IActionResult> GetPasses(int residentId) =>
        Ok(await visitorService.GetPassesAsync(residentId));
}

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class NoticesController(INoticeService noticeService) : ControllerBase
{
    private int CurrentUserId => int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);

    [HttpGet]
    public async Task<IActionResult> GetNotices([FromQuery] string? scope, [FromQuery] int? buildingId) =>
        Ok(await noticeService.GetNoticesAsync(scope, buildingId));

    [HttpPost]
    [Authorize(Roles = "SuperAdmin,CommitteeAdmin,BuildingAdmin")]
    public async Task<IActionResult> CreateNotice([FromBody] CreateNoticeRequest request) =>
        Ok(await noticeService.CreateNoticeAsync(request, CurrentUserId));

    [HttpDelete("{noticeId}")]
    [Authorize(Roles = "SuperAdmin,CommitteeAdmin")]
    public async Task<IActionResult> DeleteNotice(int noticeId)
    {
        await noticeService.DeleteNoticeAsync(noticeId);
        return NoContent();
    }
}

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class AmenitiesController(IAmenityService amenityService) : ControllerBase
{
    private int CurrentUserId => int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);

    [HttpGet]
    public async Task<IActionResult> GetAmenities([FromQuery] int? buildingId) =>
        Ok(await amenityService.GetAmenitiesAsync(buildingId));

    [HttpGet("bookings")]
    public async Task<IActionResult> GetBookings([FromQuery] int? amenityId, [FromQuery] int? flatId, [FromQuery] DateTime? date) =>
        Ok(await amenityService.GetBookingsAsync(amenityId, flatId, date));

    [HttpPost("bookings")]
    public async Task<IActionResult> CreateBooking([FromBody] CreateBookingRequest request) =>
        Ok(await amenityService.CreateBookingAsync(request));

    [HttpPost("bookings/{bookingId}/cancel")]
    public async Task<IActionResult> CancelBooking(int bookingId)
    {
        await amenityService.CancelBookingAsync(bookingId, CurrentUserId);
        return NoContent();
    }
}

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class StaffController(IStaffService staffService) : ControllerBase
{
    private int CurrentUserId => int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);

    [HttpGet]
    public async Task<IActionResult> GetStaff([FromQuery] int? buildingId, [FromQuery] string? role) =>
        Ok(await staffService.GetStaffAsync(buildingId, role));

    [HttpPost]
    [Authorize(Roles = "SuperAdmin,CommitteeAdmin")]
    public async Task<IActionResult> CreateStaff([FromBody] CreateStaffRequest request) =>
        Ok(await staffService.CreateStaffAsync(request));

    [HttpGet("attendance")]
    public async Task<IActionResult> GetAttendance([FromQuery] int? staffId, [FromQuery] DateTime? date) =>
        Ok(await staffService.GetAttendanceAsync(staffId, date));

    [HttpPost("attendance")]
    [Authorize(Roles = "SuperAdmin,CommitteeAdmin,BuildingAdmin")]
    public async Task<IActionResult> MarkAttendance([FromBody] MarkAttendanceRequest request)
    {
        await staffService.MarkAttendanceAsync(request);
        return NoContent();
    }

    [HttpGet("vendors")]
    public async Task<IActionResult> GetVendors() => Ok(await staffService.GetVendorsAsync());

    [HttpPost("vendors")]
    [Authorize(Roles = "SuperAdmin,CommitteeAdmin")]
    public async Task<IActionResult> CreateVendor([FromBody] CreateVendorRequest request) =>
        Ok(await staffService.CreateVendorAsync(request));

    [HttpGet("workorders")]
    public async Task<IActionResult> GetWorkOrders([FromQuery] string? status) =>
        Ok(await staffService.GetWorkOrdersAsync(status));

    [HttpPost("workorders")]
    [Authorize(Roles = "SuperAdmin,CommitteeAdmin,BuildingAdmin")]
    public async Task<IActionResult> CreateWorkOrder([FromBody] CreateWorkOrderRequest request) =>
        Ok(await staffService.CreateWorkOrderAsync(request, CurrentUserId));

    [HttpPut("workorders/{id}/status")]
    public async Task<IActionResult> UpdateWorkOrderStatus(int id, [FromQuery] string status, [FromQuery] decimal? actualCost)
    {
        await staffService.UpdateWorkOrderStatusAsync(id, status, actualCost);
        return NoContent();
    }
}

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class MeetingsController(IMeetingService meetingService) : ControllerBase
{
    private int CurrentUserId => int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);

    [HttpGet]
    public async Task<IActionResult> GetMeetings() => Ok(await meetingService.GetMeetingsAsync());

    [HttpPost]
    [Authorize(Roles = "SuperAdmin,CommitteeAdmin")]
    public async Task<IActionResult> CreateMeeting([FromBody] CreateMeetingRequest request) =>
        Ok(await meetingService.CreateMeetingAsync(request, CurrentUserId));

    [HttpGet("polls")]
    public async Task<IActionResult> GetPolls() => Ok(await meetingService.GetPollsAsync());

    [HttpPost("polls")]
    [Authorize(Roles = "SuperAdmin,CommitteeAdmin")]
    public async Task<IActionResult> CreatePoll([FromBody] CreatePollRequest request) =>
        Ok(await meetingService.CreatePollAsync(request, CurrentUserId));

    [HttpPost("polls/vote")]
    [Authorize(Roles = "Owner,Tenant,CommitteeAdmin")]
    public async Task<IActionResult> CastVote([FromBody] CastVoteRequest request) =>
        Ok(await meetingService.CastVoteAsync(request, CurrentUserId));
}

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class DocumentsController(IDocumentService documentService) : ControllerBase
{
    private int CurrentUserId => int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);

    [HttpGet]
    public async Task<IActionResult> GetDocuments([FromQuery] int? categoryId, [FromQuery] string? scope) =>
        Ok(await documentService.GetDocumentsAsync(categoryId, scope));

    [HttpPost("upload")]
    [Authorize(Roles = "SuperAdmin,CommitteeAdmin,BuildingAdmin,Accountant")]
    public async Task<IActionResult> Upload(
        IFormFile file, [FromForm] string title, [FromForm] int categoryId,
        [FromForm] string scope = "Society", [FromForm] int? phaseId = null, [FromForm] int? buildingId = null)
    {
        if (file == null || file.Length == 0) return BadRequest("No file provided.");
        return Ok(await documentService.UploadDocumentAsync(file, title, categoryId, scope, CurrentUserId, phaseId, buildingId));
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "SuperAdmin,CommitteeAdmin")]
    public async Task<IActionResult> Delete(int id)
    {
        await documentService.DeleteDocumentAsync(id);
        return NoContent();
    }
}

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class DashboardController(AppDbContext db) : ControllerBase
{
    [HttpGet("summary")]
    public async Task<IActionResult> GetSummary()
    {
        var today = DateTime.Today;
        var thisMonth = today.ToString("yyyy-MM");

        var totalFlats    = await db.Flats.CountAsync(f => f.IsActive);
        var occupiedFlats = await db.Flats.CountAsync(f => f.IsActive && f.OccupancyStatus != "Vacant");
        var vacantFlats   = totalFlats - occupiedFlats;

        var bills = db.MaintenanceBills.Where(b => b.BillMonth == thisMonth);
        var collected = await bills.Where(b => b.BillStatus == "Paid").SumAsync(b => (decimal?)b.Amount) ?? 0;
        var pending   = await bills.Where(b => b.BillStatus == "Pending").SumAsync(b => (decimal?)b.Amount) ?? 0;

        var openComplaints  = await db.Complaints.CountAsync(c => c.Status == "Open" || c.Status == "InProgress");
        var visitorsToday   = await db.VisitorLogs.CountAsync(l => l.EntryTime.Date == today);
        var activeNotices   = await db.Notices.CountAsync(n => n.IsActive);
        var staffPresent    = await db.StaffAttendances.CountAsync(a => a.AttendanceDate == today && a.Status == "Present");

        return Ok(new DashboardSummaryDto(totalFlats, occupiedFlats, vacantFlats,
            collected, pending, openComplaints, visitorsToday, activeNotices, staffPresent));
    }
}
