using Microsoft.EntityFrameworkCore;
using SocietyPro.API.Data;
using SocietyPro.API.DTOs;
using SocietyPro.API.Models;

namespace SocietyPro.API.Services;

public interface IPropertyService
{
    Task<List<PhaseDto>> GetPhasesAsync();
    Task<PhaseDto> CreatePhaseAsync(CreatePhaseRequest request);
    Task<PhaseDto> UpdatePhaseAsync(int phaseId, UpdatePhaseRequest request);
    Task<List<BuildingDto>> GetBuildingsAsync(int? phaseId = null);
    Task<BuildingDto> CreateBuildingAsync(CreateBuildingRequest request);
    Task<BuildingDto> UpdateBuildingAsync(int buildingId, UpdateBuildingRequest request);
    Task<List<FloorDto>> GetFloorsAsync(int buildingId);
    Task<FloorDto> AddFloorAsync(CreateFloorRequest request);
    Task DeleteFloorAsync(int floorId);
    Task<List<FlatTypeDto>> GetFlatTypesAsync();
    Task<PagedResult<FlatDto>> GetFlatsAsync(int? buildingId, int? floorId, string? occupancyStatus, int page, int pageSize);
    Task<FlatDto> GetFlatByIdAsync(int flatId);
    Task<FlatDto> AddFlatAsync(CreateFlatRequest request);
    Task<FlatDto> UpdateFlatAsync(int flatId, UpdateFlatRequest request);
    Task DeleteFlatAsync(int flatId);
    Task<List<FlatDto>> ReorderFlatsAsync(int floorId, List<FlatReorderItem> items);
    Task<List<MaintenanceRateDto>> GetMaintenanceRatesAsync();
    Task<MaintenanceRateDto> SaveMaintenanceRateAsync(int? rateId, SaveMaintenanceRateRequest request);
    Task DeleteMaintenanceRateAsync(int rateId);
}

public class PropertyService(AppDbContext db) : IPropertyService
{
    // ── Helpers ──────────────────────────────────────────────────────────────

    private static FlatDto ToDto(Flat f)
    {
        var rate = f.FlatType?.MaintenanceRateConfigs?.FirstOrDefault(r => r.IsActive);
        return new FlatDto(
            f.FlatId, f.FlatCode, f.FlatNumber, f.FloorId, f.BuildingId,
            f.Building.BuildingCode, f.FlatType?.TypeName ?? "", f.FlatTypeId,
            rate?.AreaSqFt, f.OccupancyStatus, rate?.MonthlyAmount ?? 0,
            f.SortOrder, f.IsRefugeArea);
    }

    private static BuildingDto ToBuildingDto(Building b) => new(
        b.BuildingId, b.BuildingCode, b.BuildingName, b.PhaseId, b.Phase.PhaseName,
        b.TotalFloors, b.IsActive,
        b.Flats.Count(f => f.IsActive),
        b.Flats.Count(f => f.IsActive && f.OccupancyStatus != "Vacant"),
        b.FacingDirection);

    // ── Phases / Buildings ────────────────────────────────────────────────────

    public async Task<List<PhaseDto>> GetPhasesAsync() =>
        await db.Phases.Select(p => new PhaseDto(
            p.PhaseId, p.PhaseName, p.PhaseCode,
            p.Buildings.Count(b => b.IsActive))).ToListAsync();

    public async Task<PhaseDto> CreatePhaseAsync(CreatePhaseRequest request)
    {
        var phase = new Phase { PhaseName = request.PhaseName, PhaseCode = request.PhaseCode, CreatedAt = DateTime.UtcNow };
        db.Phases.Add(phase);
        await db.SaveChangesAsync();
        return new PhaseDto(phase.PhaseId, phase.PhaseName, phase.PhaseCode, 0);
    }

    public async Task<PhaseDto> UpdatePhaseAsync(int phaseId, UpdatePhaseRequest request)
    {
        var phase = await db.Phases.Include(p => p.Buildings).FirstOrDefaultAsync(p => p.PhaseId == phaseId)
            ?? throw new KeyNotFoundException("Phase not found.");
        phase.PhaseName = request.PhaseName;
        phase.PhaseCode = request.PhaseCode;
        await db.SaveChangesAsync();
        return new PhaseDto(phase.PhaseId, phase.PhaseName, phase.PhaseCode, phase.Buildings.Count(b => b.IsActive));
    }

    public async Task<List<BuildingDto>> GetBuildingsAsync(int? phaseId)
    {
        var q = db.Buildings.Include(b => b.Phase).Include(b => b.Flats).AsQueryable();
        if (phaseId.HasValue) q = q.Where(b => b.PhaseId == phaseId);
        return (await q.ToListAsync()).Select(ToBuildingDto).ToList();
    }

    public async Task<BuildingDto> CreateBuildingAsync(CreateBuildingRequest request)
    {
        var phase = await db.Phases.Include(p => p.Buildings).FirstOrDefaultAsync(p => p.PhaseId == request.PhaseId)
            ?? throw new KeyNotFoundException("Phase not found.");
        var building = new Building
        {
            PhaseId = request.PhaseId,
            BuildingCode = request.BuildingCode,
            BuildingName = request.BuildingName,
            TotalFloors = request.TotalFloors,
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
        };
        db.Buildings.Add(building);
        await db.SaveChangesAsync();
        // Reload with Phase navigation
        var created = await db.Buildings.Include(b => b.Phase).Include(b => b.Flats)
            .FirstAsync(b => b.BuildingId == building.BuildingId);
        return ToBuildingDto(created);
    }

    public async Task<BuildingDto> UpdateBuildingAsync(int buildingId, UpdateBuildingRequest request)
    {
        var b = await db.Buildings.Include(b => b.Phase).Include(b => b.Flats)
            .FirstOrDefaultAsync(b => b.BuildingId == buildingId)
            ?? throw new KeyNotFoundException("Building not found.");
        if (request.FacingDirection != null) b.FacingDirection = request.FacingDirection;
        if (request.BuildingCode != null) b.BuildingCode = request.BuildingCode;
        if (request.BuildingName != null) b.BuildingName = request.BuildingName;
        if (request.TotalFloors.HasValue) b.TotalFloors = request.TotalFloors.Value;
        if (request.IsActive.HasValue) b.IsActive = request.IsActive.Value;
        await db.SaveChangesAsync();
        // Reload Phase nav if PhaseId changed
        await db.Entry(b).Reference(x => x.Phase).LoadAsync();
        return ToBuildingDto(b);
    }

    // ── Floors ────────────────────────────────────────────────────────────────

    public async Task<List<FloorDto>> GetFloorsAsync(int buildingId) =>
        await db.Floors.Where(f => f.BuildingId == buildingId)
            .OrderBy(f => f.FloorNumber)
            .Select(f => new FloorDto(f.FloorId, f.FloorNumber, f.FloorLabel, f.BuildingId,
                f.Flats.Count(x => x.IsActive)))
            .ToListAsync();

    public async Task<FloorDto> AddFloorAsync(CreateFloorRequest request)
    {
        var floor = new Floor
        {
            BuildingId = request.BuildingId,
            FloorNumber = request.FloorNumber,
            FloorLabel  = request.FloorLabel,
        };
        db.Floors.Add(floor);
        await db.SaveChangesAsync();
        return new FloorDto(floor.FloorId, floor.FloorNumber, floor.FloorLabel, floor.BuildingId, 0);
    }

    public async Task DeleteFloorAsync(int floorId)
    {
        var flats = await db.Flats.Where(f => f.FloorId == floorId).ToListAsync();
        if (flats.Any(f => f.Residents.Any()))
            throw new InvalidOperationException("Cannot delete floor with active residents.");
        db.Flats.RemoveRange(flats);
        var floor = await db.Floors.FindAsync(floorId) ?? throw new KeyNotFoundException("Floor not found.");
        db.Floors.Remove(floor);
        await db.SaveChangesAsync();
    }

    // ── Flat Types ────────────────────────────────────────────────────────────

    public async Task<List<FlatTypeDto>> GetFlatTypesAsync() =>
        await db.FlatTypes.Select(ft => new FlatTypeDto(ft.FlatTypeId, ft.TypeName)).ToListAsync();

    // ── Flats ─────────────────────────────────────────────────────────────────

    public async Task<PagedResult<FlatDto>> GetFlatsAsync(int? buildingId, int? floorId, string? occupancyStatus, int page, int pageSize)
    {
        var q = db.Flats.Include(f => f.FlatType).ThenInclude(ft => ft.MaintenanceRateConfigs)
                        .Include(f => f.Building)
            .Where(f => f.IsActive).AsQueryable();
        if (buildingId.HasValue)      q = q.Where(f => f.BuildingId == buildingId);
        if (floorId.HasValue)         q = q.Where(f => f.FloorId == floorId);
        if (!string.IsNullOrEmpty(occupancyStatus)) q = q.Where(f => f.OccupancyStatus == occupancyStatus);

        var total = await q.CountAsync();
        var items = await q.OrderBy(f => f.SortOrder).ThenBy(f => f.FlatCode)
            .Skip((page - 1) * pageSize).Take(pageSize)
            .ToListAsync();
        return new PagedResult<FlatDto>(items.Select(ToDto).ToList(), total, page, pageSize);
    }

    public async Task<FlatDto> GetFlatByIdAsync(int flatId)
    {
        var f = await db.Flats.Include(f => f.FlatType).ThenInclude(ft => ft.MaintenanceRateConfigs)
                               .Include(f => f.Building)
            .FirstOrDefaultAsync(f => f.FlatId == flatId)
            ?? throw new KeyNotFoundException($"Flat {flatId} not found.");
        return ToDto(f);
    }

    public async Task<FlatDto> AddFlatAsync(CreateFlatRequest request)
    {
        var floor = await db.Floors.Include(f => f.Building).FirstOrDefaultAsync(f => f.FloorId == request.FloorId)
            ?? throw new KeyNotFoundException("Floor not found.");
        _ = await db.FlatTypes.FindAsync(request.FlatTypeId)
            ?? throw new KeyNotFoundException("FlatType not found.");

        // Determine sort order = next slot on this floor
        var existingCount = await db.Flats.CountAsync(f => f.FloorId == request.FloorId && f.IsActive);
        var sortOrder = existingCount + 1;

        var flat = new Flat
        {
            FloorId    = request.FloorId,
            BuildingId = floor.BuildingId,
            FlatTypeId = request.FlatTypeId,
            FlatNumber = request.FlatNumber,
            FlatCode   = $"{floor.Building.BuildingCode}-{request.FlatNumber}",
            SortOrder  = sortOrder,
        };
        db.Flats.Add(flat);
        await db.SaveChangesAsync();
        return await GetFlatByIdAsync(flat.FlatId);
    }

    public async Task<FlatDto> UpdateFlatAsync(int flatId, UpdateFlatRequest request)
    {
        var flat = await db.Flats.FindAsync(flatId) ?? throw new KeyNotFoundException("Flat not found.");
        flat.OccupancyStatus = request.OccupancyStatus;
        flat.FlatTypeId = request.FlatTypeId;
        flat.IsRefugeArea = request.IsRefugeArea;
        await db.SaveChangesAsync();
        return await GetFlatByIdAsync(flatId);
    }

    public async Task DeleteFlatAsync(int flatId)
    {
        var flat = await db.Flats.Include(f => f.Residents).FirstOrDefaultAsync(f => f.FlatId == flatId)
            ?? throw new KeyNotFoundException("Flat not found.");
        if (flat.Residents.Any())
            throw new InvalidOperationException("Cannot delete flat with active residents.");
        flat.IsActive = false;
        await db.SaveChangesAsync();
    }

    public async Task<List<FlatDto>> ReorderFlatsAsync(int floorId, List<FlatReorderItem> items)
    {
        var flatIds = items.Select(i => i.FlatId).ToList();
        var flats = await db.Flats.Where(f => f.FloorId == floorId && flatIds.Contains(f.FlatId)).ToListAsync();
        foreach (var item in items)
        {
            var flat = flats.FirstOrDefault(f => f.FlatId == item.FlatId);
            if (flat != null) flat.SortOrder = item.SortOrder;
        }
        await db.SaveChangesAsync();

        return await db.Flats.Include(f => f.FlatType).ThenInclude(ft => ft.MaintenanceRateConfigs)
                              .Include(f => f.Building)
            .Where(f => f.FloorId == floorId && f.IsActive)
            .OrderBy(f => f.SortOrder)
            .ToListAsync()
            .ContinueWith(t => t.Result.Select(ToDto).ToList());
    }

    // ── Maintenance Rates ─────────────────────────────────────────────────────

    public async Task<List<MaintenanceRateDto>> GetMaintenanceRatesAsync() =>
        await db.MaintenanceRateConfigs
            .Include(r => r.FlatType)
            .OrderBy(r => r.FlatTypeId).ThenBy(r => r.AreaSqFt)
            .Select(r => new MaintenanceRateDto(r.RateId, r.FlatTypeId, r.FlatType.TypeName, r.AreaSqFt, r.MonthlyAmount, r.IsActive))
            .ToListAsync();

    public async Task<MaintenanceRateDto> SaveMaintenanceRateAsync(int? rateId, SaveMaintenanceRateRequest request)
    {
        MaintenanceRateConfig rate;
        if (rateId.HasValue)
        {
            rate = await db.MaintenanceRateConfigs.FindAsync(rateId.Value) ?? throw new KeyNotFoundException("Rate not found.");
        }
        else
        {
            rate = new MaintenanceRateConfig();
            db.MaintenanceRateConfigs.Add(rate);
        }
        rate.FlatTypeId    = request.FlatTypeId;
        rate.AreaSqFt      = request.AreaSqFt;
        rate.MonthlyAmount = request.MonthlyAmount;
        rate.UpdatedAt     = DateTime.UtcNow;
        await db.SaveChangesAsync();

        var ft = await db.FlatTypes.FindAsync(rate.FlatTypeId);
        return new MaintenanceRateDto(rate.RateId, rate.FlatTypeId, ft?.TypeName ?? "", rate.AreaSqFt, rate.MonthlyAmount, rate.IsActive);
    }

    public async Task DeleteMaintenanceRateAsync(int rateId)
    {
        var rate = await db.MaintenanceRateConfigs.FindAsync(rateId) ?? throw new KeyNotFoundException("Rate not found.");
        db.MaintenanceRateConfigs.Remove(rate);
        await db.SaveChangesAsync();
    }
}


