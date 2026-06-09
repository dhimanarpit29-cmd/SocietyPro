using Microsoft.EntityFrameworkCore;
using SocietyPro.API.Models;

namespace SocietyPro.API.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    // Property
    public DbSet<Phase> Phases => Set<Phase>();
    public DbSet<Building> Buildings => Set<Building>();
    public DbSet<Floor> Floors => Set<Floor>();
    public DbSet<FlatType> FlatTypes => Set<FlatType>();
    public DbSet<Flat> Flats => Set<Flat>();
    public DbSet<MaintenanceRateConfig> MaintenanceRateConfigs => Set<MaintenanceRateConfig>();

    // System Configuration
    public DbSet<SocietySettings> SocietySettings => Set<SocietySettings>();

    // Users & Residents
    public DbSet<Role> Roles => Set<Role>();
    public DbSet<User> Users => Set<User>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<Resident> Residents => Set<Resident>();
    public DbSet<ResidentDocument> ResidentDocuments => Set<ResidentDocument>();
    public DbSet<Vehicle> Vehicles => Set<Vehicle>();
    public DbSet<AppMenu> Menus => Set<AppMenu>();
    public DbSet<RoleMenuPermission> RoleMenuPermissions => Set<RoleMenuPermission>();

    // Financial
    public DbSet<MaintenanceBill> MaintenanceBills => Set<MaintenanceBill>();
    public DbSet<Payment> Payments => Set<Payment>();
    public DbSet<Expense> Expenses => Set<Expense>();
    public DbSet<FundLedger> FundLedgers => Set<FundLedger>();

    // Complaints & Operations
    public DbSet<ComplaintCategory> ComplaintCategories => Set<ComplaintCategory>();
    public DbSet<Complaint> Complaints => Set<Complaint>();
    public DbSet<ComplaintComment> ComplaintComments => Set<ComplaintComment>();

    // Visitors
    public DbSet<Visitor> Visitors => Set<Visitor>();
    public DbSet<VisitorPass> VisitorPasses => Set<VisitorPass>();
    public DbSet<VisitorLog> VisitorLogs => Set<VisitorLog>();

    // Notices
    public DbSet<Notice> Notices => Set<Notice>();

    // Amenities
    public DbSet<AmenityType> AmenityTypes => Set<AmenityType>();
    public DbSet<Amenity> Amenities => Set<Amenity>();
    public DbSet<AmenityBooking> AmenityBookings => Set<AmenityBooking>();

    // Parking
    public DbSet<ParkingSlot> ParkingSlots => Set<ParkingSlot>();
    public DbSet<ParkingAssignment> ParkingAssignments => Set<ParkingAssignment>();

    // Staff & Vendors
    public DbSet<Staff> Staff => Set<Staff>();
    public DbSet<StaffAttendance> StaffAttendances => Set<StaffAttendance>();
    public DbSet<Vendor> Vendors => Set<Vendor>();
    public DbSet<WorkOrder> WorkOrders => Set<WorkOrder>();

    // Meetings & Polls
    public DbSet<Meeting> Meetings => Set<Meeting>();
    public DbSet<MeetingAgenda> MeetingAgendas => Set<MeetingAgenda>();
    public DbSet<Poll> Polls => Set<Poll>();
    public DbSet<PollOption> PollOptions => Set<PollOption>();
    public DbSet<PollVote> PollVotes => Set<PollVote>();

    // Documents
    public DbSet<DocumentCategory> DocumentCategories => Set<DocumentCategory>();
    public DbSet<Document> Documents => Set<Document>();

    // Security
    public DbSet<SecurityIncident> SecurityIncidents => Set<SecurityIncident>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();

    protected override void OnModelCreating(ModelBuilder mb)
    {
        base.OnModelCreating(mb);

        mb.Entity<User>().HasIndex(u => u.Email).IsUnique();
        mb.Entity<User>().HasIndex(u => u.PhoneNumber).IsUnique();
        mb.Entity<Flat>().HasIndex(f => f.FlatCode).IsUnique();
        mb.Entity<RoleMenuPermission>().HasIndex(r => new { r.RoleId, r.MenuId }).IsUnique();
        mb.Entity<MaintenanceBill>().HasIndex(b => new { b.FlatId, b.BillMonth }).IsUnique();
        mb.Entity<Payment>().HasIndex(p => p.ReceiptNumber).IsUnique();
        mb.Entity<PollVote>().HasIndex(v => new { v.PollId, v.FlatId }).IsUnique();

        // Table name overrides where SQL name differs from EF Core DbSet name
        mb.Entity<FundLedger>().ToTable("FundLedger");
        mb.Entity<StaffAttendance>().ToTable("StaffAttendance");

        mb.Entity<SocietySettings>().HasData(
            new SocietySettings
            {
                SettingsId = 1,
                SocietyName = "Mantra Monarch Society",
                Tagline = "Modern Living, Smart Management",
                Address = "Survey No. 45/2, Hadapsar",
                City = "Pune",
                State = "Maharashtra",
                Pincode = "411028",
                ContactEmail = "admin@mantramonarch.in",
                ContactPhone = "9876543210",
                RegistrationNo = "MH-2019-COOP-4521",
                EstablishedYear = 2019,
                UpdatedAt = new DateTime(2024, 1, 1),
            }
        );

        // Seed roles
        mb.Entity<Role>().HasData(
            new Role { RoleId = 1, RoleName = "SuperAdmin",       Description = "Full system access" },
            new Role { RoleId = 2, RoleName = "CommitteeAdmin",   Description = "Society/Phase level management" },
            new Role { RoleId = 3, RoleName = "BuildingAdmin",    Description = "Building-level operations" },
            new Role { RoleId = 4, RoleName = "Owner",            Description = "Flat owner" },
            new Role { RoleId = 5, RoleName = "Tenant",           Description = "Tenant" },
            new Role { RoleId = 6, RoleName = "SecurityGuard",    Description = "Gate and visitor management" },
            new Role { RoleId = 7, RoleName = "MaintenanceStaff", Description = "Complaints and work orders" },
            new Role { RoleId = 8, RoleName = "Accountant",       Description = "Financial module only" }
        );

        // Seed flat types
        mb.Entity<FlatType>().HasData(
            new FlatType { FlatTypeId = 1, TypeName = "2BHK" },
            new FlatType { FlatTypeId = 2, TypeName = "3BHK" },
            new FlatType { FlatTypeId = 3, TypeName = "Duplex" }
        );

        // Seed phases
        mb.Entity<Phase>().HasData(
            new Phase { PhaseId = 1, PhaseName = "Phase 1", PhaseCode = "PH1", CreatedAt = new DateTime(2024,1,1) },
            new Phase { PhaseId = 2, PhaseName = "Phase 2", PhaseCode = "PH2", CreatedAt = new DateTime(2024,1,1) },
            new Phase { PhaseId = 3, PhaseName = "Phase 3", PhaseCode = "PH3", CreatedAt = new DateTime(2024,1,1) }
        );

        // Seed buildings
        mb.Entity<Building>().HasData(
            new Building { BuildingId = 1, PhaseId = 1, BuildingCode = "A1", BuildingName = "Building A1", TotalFloors = 20, IsActive = true, CreatedAt = new DateTime(2024,1,1) },
            new Building { BuildingId = 2, PhaseId = 1, BuildingCode = "A2", BuildingName = "Building A2", TotalFloors = 20, IsActive = true, CreatedAt = new DateTime(2024,1,1) },
            new Building { BuildingId = 3, PhaseId = 2, BuildingCode = "A3", BuildingName = "Building A3", TotalFloors = 20, IsActive = true, CreatedAt = new DateTime(2024,1,1) },
            new Building { BuildingId = 4, PhaseId = 3, BuildingCode = "A4", BuildingName = "Building A4", TotalFloors = 20, IsActive = true, CreatedAt = new DateTime(2024,1,1) },
            new Building { BuildingId = 5, PhaseId = 3, BuildingCode = "A5", BuildingName = "Building A5", TotalFloors = 20, IsActive = true, CreatedAt = new DateTime(2024,1,1) }
        );

        // Seed menus
        mb.Entity<AppMenu>().HasData(
            new AppMenu { MenuId = 1,  MenuKey = "dashboard",   MenuName = "Dashboard",      Icon = "FiGrid",          MenuPath = "/dashboard",   SortOrder = 1  },
            new AppMenu { MenuId = 2,  MenuKey = "residents",   MenuName = "Residents",      Icon = "FiUsers",         MenuPath = "/residents",   SortOrder = 2  },
            new AppMenu { MenuId = 3,  MenuKey = "financials",  MenuName = "Financials",     Icon = "FiDollarSign",    MenuPath = "/financials",  SortOrder = 3  },
            new AppMenu { MenuId = 4,  MenuKey = "complaints",  MenuName = "Complaints",     Icon = "FiAlertCircle",   MenuPath = "/complaints",  SortOrder = 4  },
            new AppMenu { MenuId = 5,  MenuKey = "visitors",    MenuName = "Visitors",       Icon = "FiUserCheck",     MenuPath = "/visitors",    SortOrder = 5  },
            new AppMenu { MenuId = 6,  MenuKey = "notices",     MenuName = "Notice Board",   Icon = "FiBell",          MenuPath = "/notices",     SortOrder = 6  },
            new AppMenu { MenuId = 7,  MenuKey = "amenities",   MenuName = "Amenities",      Icon = "FiStar",          MenuPath = "/amenities",   SortOrder = 7  },
            new AppMenu { MenuId = 8,  MenuKey = "parking",     MenuName = "Parking",        Icon = "FiMapPin",        MenuPath = "/parking",     SortOrder = 8  },
            new AppMenu { MenuId = 9,  MenuKey = "staff",       MenuName = "Staff & Vendors",Icon = "FiBriefcase",     MenuPath = "/staff",       SortOrder = 9  },
            new AppMenu { MenuId = 10, MenuKey = "meetings",    MenuName = "Meetings",       Icon = "FiCalendar",      MenuPath = "/meetings",    SortOrder = 10 },
            new AppMenu { MenuId = 11, MenuKey = "documents",   MenuName = "Documents",      Icon = "FiFolder",        MenuPath = "/documents",   SortOrder = 11 },
            new AppMenu { MenuId = 12, MenuKey = "security",    MenuName = "Security",       Icon = "FiShield",        MenuPath = "/security",    SortOrder = 12 },
            new AppMenu { MenuId = 13, MenuKey = "settings",    MenuName = "Settings",       Icon = "FiSettings",      MenuPath = "/settings",    SortOrder = 13 },
            new AppMenu { MenuId = 14, MenuKey = "admin",       MenuName = "Administration", Icon = "FiLock",          MenuPath = "/admin/users", SortOrder = 14 }
        );

        // ── Role-Menu permissions ──────────────────────────────
        // SuperAdmin (1): all 14 menus
        var pid = 1;
        for (var m = 1; m <= 14; m++)
            mb.Entity<RoleMenuPermission>().HasData(new RoleMenuPermission { PermissionId = pid++, RoleId = 1, MenuId = m });

        // CommitteeAdmin (2): menus 1-13 (no admin)
        int[] committeeMenus = [1,2,3,4,5,6,7,8,9,10,11,12,13];
        foreach (var m in committeeMenus)
            mb.Entity<RoleMenuPermission>().HasData(new RoleMenuPermission { PermissionId = pid++, RoleId = 2, MenuId = m });

        // BuildingAdmin (3): dashboard, residents, complaints, visitors, notices, staff
        int[] buildingAdminMenus = [1,2,4,5,6,9];
        foreach (var m in buildingAdminMenus)
            mb.Entity<RoleMenuPermission>().HasData(new RoleMenuPermission { PermissionId = pid++, RoleId = 3, MenuId = m });

        // Owner (4): dashboard, complaints, notices, amenities, meetings, documents
        int[] ownerMenus = [1,4,6,7,10,11];
        foreach (var m in ownerMenus)
            mb.Entity<RoleMenuPermission>().HasData(new RoleMenuPermission { PermissionId = pid++, RoleId = 4, MenuId = m });

        // Tenant (5): dashboard, complaints, notices, amenities, meetings
        int[] tenantMenus = [1,4,6,7,10];
        foreach (var m in tenantMenus)
            mb.Entity<RoleMenuPermission>().HasData(new RoleMenuPermission { PermissionId = pid++, RoleId = 5, MenuId = m });

        // SecurityGuard (6): dashboard, visitors, security
        int[] guardMenus = [1,5,12];
        foreach (var m in guardMenus)
            mb.Entity<RoleMenuPermission>().HasData(new RoleMenuPermission { PermissionId = pid++, RoleId = 6, MenuId = m });

        // MaintenanceStaff (7): dashboard, complaints
        int[] maintMenus = [1,4];
        foreach (var m in maintMenus)
            mb.Entity<RoleMenuPermission>().HasData(new RoleMenuPermission { PermissionId = pid++, RoleId = 7, MenuId = m });

        // Accountant (8): dashboard, financials, documents
        int[] accountantMenus = [1,3,11];
        foreach (var m in accountantMenus)
            mb.Entity<RoleMenuPermission>().HasData(new RoleMenuPermission { PermissionId = pid++, RoleId = 8, MenuId = m });
    }
}
