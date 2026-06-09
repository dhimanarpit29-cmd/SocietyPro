namespace SocietyPro.API.Models;
using System.ComponentModel.DataAnnotations;

public class Phase
{
    public int PhaseId { get; set; }
    public string PhaseName { get; set; } = string.Empty;
    public string PhaseCode { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public ICollection<Building> Buildings { get; set; } = [];
}

public class Building
{
    public int BuildingId { get; set; }
    public int PhaseId { get; set; }
    public Phase Phase { get; set; } = null!;
    public string BuildingCode { get; set; } = string.Empty;
    public string BuildingName { get; set; } = string.Empty;
    public int TotalFloors { get; set; } = 20;
    public string? FacingDirection { get; set; }   // North | South | East | West
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public ICollection<Floor> Floors { get; set; } = [];
    public ICollection<Flat> Flats { get; set; } = [];
}

public class Floor
{
    public int FloorId { get; set; }
    public int BuildingId { get; set; }
    public Building Building { get; set; } = null!;
    public int FloorNumber { get; set; }
    public string FloorLabel { get; set; } = string.Empty;
    public ICollection<Flat> Flats { get; set; } = [];
}

public class FlatType
{
    public int FlatTypeId { get; set; }
    public string TypeName { get; set; } = string.Empty;
    public ICollection<MaintenanceRateConfig> MaintenanceRateConfigs { get; set; } = [];
}

public class Flat
{
    public int FlatId { get; set; }
    public int FloorId { get; set; }
    public Floor Floor { get; set; } = null!;
    public int BuildingId { get; set; }
    public Building Building { get; set; } = null!;
    public string FlatNumber { get; set; } = string.Empty;
    public string FlatCode { get; set; } = string.Empty;
    public int FlatTypeId { get; set; }
    public FlatType FlatType { get; set; } = null!;
    public string OccupancyStatus { get; set; } = "Vacant";
    public int SortOrder { get; set; } = 1;
    public bool IsRefugeArea { get; set; } = false;
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public ICollection<Resident> Residents { get; set; } = [];
}

public class MaintenanceRateConfig
{
    [Key]
    public int RateId { get; set; }
    public int FlatTypeId { get; set; }
    public FlatType FlatType { get; set; } = null!;
    public decimal AreaSqFt { get; set; }
    public decimal MonthlyAmount { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
