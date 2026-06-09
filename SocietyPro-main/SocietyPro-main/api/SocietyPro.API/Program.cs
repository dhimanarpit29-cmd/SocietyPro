using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using SocietyPro.API.Data;
using SocietyPro.API.Services;
using SocietyPro.API.Middleware;
using System.Text;

var builder = WebApplication.CreateBuilder(args);

// ── Database ──────────────────────────────────────────────────
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

// ── JWT Auth ──────────────────────────────────────────────────
var jwt = builder.Configuration.GetSection("JwtSettings");
var key = Encoding.UTF8.GetBytes(jwt["SecretKey"]!);

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer           = true,
            ValidateAudience         = true,
            ValidateLifetime         = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer              = jwt["Issuer"],
            ValidAudience            = jwt["Audience"],
            IssuerSigningKey         = new SymmetricSecurityKey(key)
        };
    });

builder.Services.AddAuthorization();
builder.Services.AddAutoMapper(typeof(Program));

// ── DI Registrations ──────────────────────────────────────────
builder.Services.AddScoped<ISocietySettingsService, SocietySettingsService>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IUserAdminService, UserAdminService>();
builder.Services.AddScoped<ICurrentUserContext, CurrentUserContext>();
builder.Services.AddScoped<IPropertyService, PropertyService>();
builder.Services.AddScoped<IResidentService, ResidentService>();
builder.Services.AddScoped<IFinancialService, FinancialService>();
builder.Services.AddScoped<IComplaintService, ComplaintService>();
builder.Services.AddScoped<IVisitorService, VisitorService>();
builder.Services.AddScoped<INoticeService, NoticeService>();
builder.Services.AddScoped<IAmenityService, AmenityService>();
builder.Services.AddScoped<IStaffService, StaffService>();
builder.Services.AddScoped<IMeetingService, MeetingService>();
builder.Services.AddScoped<IDocumentService, DocumentService>();
builder.Services.AddScoped<IAuditService, AuditService>();
builder.Services.AddHttpContextAccessor();

// ── CORS ──────────────────────────────────────────────────────
var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()!;
builder.Services.AddCors(o =>
    o.AddPolicy("SocietyProPolicy", p =>
        p.WithOrigins(allowedOrigins).AllowAnyHeader().AllowAnyMethod()));

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo { Title = "SocietyPro API", Version = "v1" });
    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name = "Authorization", Type = SecuritySchemeType.Http,
        Scheme = "Bearer", BearerFormat = "JWT", In = ParameterLocation.Header
    });
    c.AddSecurityRequirement(new OpenApiSecurityRequirement {{
        new OpenApiSecurityScheme { Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" } },
        Array.Empty<string>()
    }});
});

var app = builder.Build();
app.UseSwagger();
app.UseSwaggerUI(c => c.SwaggerEndpoint("/swagger/v1/swagger.json", "SocietyPro API v1"));
app.UseMiddleware<ErrorHandlingMiddleware>();
app.UseCors("SocietyProPolicy");
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

// ── DB Startup Migrations (raw SqlConnection — no EF model init) ─────────────
var _connStr = builder.Configuration.GetConnectionString("DefaultConnection")!;
try
{
    using var _conn = new Microsoft.Data.SqlClient.SqlConnection(_connStr);
    _conn.Open();
    Console.WriteLine("[STARTUP] DB connected. Running migrations...");

    static void RunSql(Microsoft.Data.SqlClient.SqlConnection c, string sql)
    {
        using var cmd = c.CreateCommand();
        cmd.CommandText = sql;
        cmd.CommandTimeout = 60;
        try { cmd.ExecuteNonQuery(); }
        catch (Exception ex) { Console.WriteLine($"[MIG WARN] {ex.Message}"); }
    }

    // ── Core tables via EnsureCreated equivalent (create tables that EF manages) ─
    // We create the core schema manually here for first-time installs.
    // On existing installs all CREATE TABLE blocks are guarded with IF NOT EXISTS.

    RunSql(_conn, """
        IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Phases' AND xtype='U')
        BEGIN
            CREATE TABLE Phases (
                PhaseId   INT NOT NULL PRIMARY KEY IDENTITY(1,1),
                PhaseName NVARCHAR(100) NOT NULL,
                PhaseCode NVARCHAR(20) NOT NULL,
                CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE()
            );
            INSERT INTO Phases (PhaseName, PhaseCode) VALUES ('Phase 1','P1'),('Phase 2','P2'),('Phase 3','P3');
        END
        """);

    RunSql(_conn, """
        IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Roles' AND xtype='U')
        BEGIN
            CREATE TABLE Roles (
                RoleId      INT NOT NULL PRIMARY KEY IDENTITY(1,1),
                RoleName    NVARCHAR(100) NOT NULL,
                Description NVARCHAR(300) NULL
            );
            INSERT INTO Roles (RoleId, RoleName, Description) VALUES
                (1,'SuperAdmin','Full system access'),
                (2,'CommitteeAdmin','Society/Phase level management'),
                (3,'BuildingAdmin','Building-level operations'),
                (4,'Owner','Flat owner'),
                (5,'Tenant','Tenant'),
                (6,'SecurityGuard','Gate and visitor management'),
                (7,'MaintenanceStaff','Complaints and work orders'),
                (8,'Accountant','Financial module only');
        END
        """);

    RunSql(_conn, """
        IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Users' AND xtype='U')
        BEGIN
            CREATE TABLE Users (
                UserId       INT NOT NULL PRIMARY KEY IDENTITY(1,1),
                RoleId       INT NOT NULL REFERENCES Roles(RoleId),
                PhaseId      INT NULL REFERENCES Phases(PhaseId),
                FullName     NVARCHAR(200) NOT NULL,
                Email        NVARCHAR(200) NULL,
                PhoneNumber  NVARCHAR(20) NOT NULL UNIQUE,
                PasswordHash NVARCHAR(300) NOT NULL,
                IsActive     BIT NOT NULL DEFAULT 1,
                CreatedAt    DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
                UpdatedAt    DATETIME2 NOT NULL DEFAULT GETUTCDATE()
            );
            INSERT INTO Users (RoleId, PhaseId, FullName, Email, PhoneNumber, PasswordHash, IsActive, CreatedAt, UpdatedAt)
            VALUES (1, NULL, 'Super Admin', 'admin@mantramonarch.in', '9999999999',
                '$2a$11$ChLvserCUMZJc6xP0uJlNe60md3sD4FctpYc8IxFXfqd.r7bopaM2', 1, GETUTCDATE(), GETUTCDATE());
        END
        """);

    RunSql(_conn, """
        IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='FlatTypes' AND xtype='U')
        BEGIN
            CREATE TABLE FlatTypes (
                FlatTypeId INT NOT NULL PRIMARY KEY IDENTITY(1,1),
                TypeName   NVARCHAR(50) NOT NULL
            );
            INSERT INTO FlatTypes (TypeName) VALUES ('2BHK'), ('3BHK'), ('Duplex');
        END
        """);

    RunSql(_conn, """
        IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Buildings' AND xtype='U')
        BEGIN
            CREATE TABLE Buildings (
                BuildingId   INT NOT NULL PRIMARY KEY IDENTITY(1,1),
                PhaseId      INT NOT NULL REFERENCES Phases(PhaseId),
                BuildingCode NVARCHAR(20) NOT NULL,
                BuildingName NVARCHAR(100) NOT NULL,
                TotalFloors  INT NOT NULL DEFAULT 20,
                FacingDirection NVARCHAR(20) NULL,
                IsActive     BIT NOT NULL DEFAULT 1,
                CreatedAt    DATETIME2 NOT NULL DEFAULT GETUTCDATE()
            );
            INSERT INTO Buildings (PhaseId, BuildingCode, BuildingName, TotalFloors) VALUES
                (1,'A1','Building A1',20),(1,'A2','Building A2',20),
                (2,'A3','Building A3',20),
                (3,'A4','Building A4',20),(3,'A5','Building A5',20);
        END
        """);

    RunSql(_conn, """
        IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Floors' AND xtype='U')
        BEGIN
            CREATE TABLE Floors (
                FloorId     INT NOT NULL PRIMARY KEY IDENTITY(1,1),
                BuildingId  INT NOT NULL REFERENCES Buildings(BuildingId),
                FloorNumber INT NOT NULL,
                FloorLabel  NVARCHAR(50) NOT NULL
            );
        END
        """);

    RunSql(_conn, """
        IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Flats' AND xtype='U')
        BEGIN
            CREATE TABLE Flats (
                FlatId                    INT NOT NULL PRIMARY KEY IDENTITY(1,1),
                FloorId                   INT NOT NULL REFERENCES Floors(FloorId),
                BuildingId                INT NOT NULL REFERENCES Buildings(BuildingId),
                FlatNumber                NVARCHAR(20) NOT NULL,
                FlatCode                  NVARCHAR(50) NOT NULL UNIQUE,
                FlatTypeId                INT NOT NULL REFERENCES FlatTypes(FlatTypeId),
                AreaSqFt                  DECIMAL(10,2) NULL,
                OccupancyStatus           NVARCHAR(30) NOT NULL DEFAULT 'Vacant',
                MaintenanceAmountMonthly  DECIMAL(10,2) NOT NULL DEFAULT 0,
                SortOrder                 INT NOT NULL DEFAULT 1,
                IsRefugeArea              BIT NOT NULL DEFAULT 0,
                IsActive                  BIT NOT NULL DEFAULT 1,
                CreatedAt                 DATETIME2 NOT NULL DEFAULT GETUTCDATE()
            );
        END
        """);

    RunSql(_conn, """
        IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Residents' AND xtype='U')
        BEGIN
            CREATE TABLE Residents (
                ResidentId    INT NOT NULL PRIMARY KEY IDENTITY(1,1),
                FlatId        INT NOT NULL REFERENCES Flats(FlatId),
                UserId        INT NULL REFERENCES Users(UserId),
                FullName      NVARCHAR(200) NOT NULL,
                ResidentType  NVARCHAR(20) NOT NULL DEFAULT 'Owner',
                Email         NVARCHAR(200) NULL,
                PhoneNumber   NVARCHAR(20) NULL,
                AadhaarNumber NVARCHAR(20) NULL,
                PanNumber     NVARCHAR(20) NULL,
                MoveInDate    DATE NULL,
                MoveOutDate   DATE NULL,
                IsActive      BIT NOT NULL DEFAULT 1,
                CreatedAt     DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
                UpdatedAt     DATETIME2 NOT NULL DEFAULT GETUTCDATE()
            );
        END
        """);

    RunSql(_conn, """
        IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='MaintenanceBills' AND xtype='U')
        BEGIN
            CREATE TABLE MaintenanceBills (
                BillId                   INT NOT NULL PRIMARY KEY IDENTITY(1,1),
                FlatId                   INT NOT NULL REFERENCES Flats(FlatId),
                BillMonth                DATE NOT NULL,
                AmountDue                DECIMAL(10,2) NOT NULL,
                AmountPaid               DECIMAL(10,2) NOT NULL DEFAULT 0,
                PenaltyAmount            DECIMAL(10,2) NOT NULL DEFAULT 0,
                Status                   NVARCHAR(20) NOT NULL DEFAULT 'Pending',
                DueDate                  DATE NULL,
                GeneratedAt              DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
                CONSTRAINT UQ_Bill_Flat_Month UNIQUE (FlatId, BillMonth)
            );
        END
        """);

    RunSql(_conn, """
        IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Payments' AND xtype='U')
        BEGIN
            CREATE TABLE Payments (
                PaymentId     INT NOT NULL PRIMARY KEY IDENTITY(1,1),
                BillId        INT NOT NULL REFERENCES MaintenanceBills(BillId),
                FlatId        INT NOT NULL REFERENCES Flats(FlatId),
                Amount        DECIMAL(10,2) NOT NULL,
                PaymentMethod NVARCHAR(30) NOT NULL,
                ReceiptNumber NVARCHAR(50) NOT NULL UNIQUE,
                TransactionId NVARCHAR(100) NULL,
                PaidAt        DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
                Notes         NVARCHAR(500) NULL
            );
        END
        """);

    RunSql(_conn, """
        IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Complaints' AND xtype='U')
        BEGIN
            CREATE TABLE Complaints (
                ComplaintId   INT NOT NULL PRIMARY KEY IDENTITY(1,1),
                FlatId        INT NOT NULL REFERENCES Flats(FlatId),
                ResidentId    INT NULL REFERENCES Residents(ResidentId),
                Category      NVARCHAR(50) NOT NULL,
                Title         NVARCHAR(200) NOT NULL,
                Description   NVARCHAR(1000) NULL,
                Status        NVARCHAR(20) NOT NULL DEFAULT 'Open',
                Priority      NVARCHAR(20) NOT NULL DEFAULT 'Medium',
                AssignedToUserId INT NULL REFERENCES Users(UserId),
                CreatedAt     DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
                UpdatedAt     DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
                ResolvedAt    DATETIME2 NULL
            );
        END
        """);

    RunSql(_conn, """
        IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Visitors' AND xtype='U')
        BEGIN
            CREATE TABLE Visitors (
                VisitorId     INT NOT NULL PRIMARY KEY IDENTITY(1,1),
                FlatId        INT NOT NULL REFERENCES Flats(FlatId),
                VisitorName   NVARCHAR(200) NOT NULL,
                PhoneNumber   NVARCHAR(20) NULL,
                Purpose       NVARCHAR(200) NULL,
                VehicleNumber NVARCHAR(30) NULL,
                CheckInTime   DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
                CheckOutTime  DATETIME2 NULL,
                ApprovedByResidentId INT NULL REFERENCES Residents(ResidentId),
                Status        NVARCHAR(20) NOT NULL DEFAULT 'CheckedIn'
            );
        END
        """);

    RunSql(_conn, """
        IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Notices' AND xtype='U')
        BEGIN
            CREATE TABLE Notices (
                NoticeId      INT NOT NULL PRIMARY KEY IDENTITY(1,1),
                Title         NVARCHAR(200) NOT NULL,
                Content       NVARCHAR(4000) NULL,
                Scope         NVARCHAR(30) NOT NULL DEFAULT 'Society',
                ScopeId       INT NULL,
                PublishedByUserId INT NOT NULL REFERENCES Users(UserId),
                IsActive      BIT NOT NULL DEFAULT 1,
                PublishedAt   DATETIME2 NOT NULL DEFAULT GETUTCDATE()
            );
        END
        """);

    RunSql(_conn, """
        IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Amenities' AND xtype='U')
        BEGIN
            CREATE TABLE Amenities (
                AmenityId    INT NOT NULL PRIMARY KEY IDENTITY(1,1),
                Name         NVARCHAR(100) NOT NULL,
                Description  NVARCHAR(500) NULL,
                Capacity     INT NULL,
                BookingFee   DECIMAL(10,2) NULL,
                IsActive     BIT NOT NULL DEFAULT 1
            );
        END
        """);

    RunSql(_conn, """
        IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='AmenityBookings' AND xtype='U')
        BEGIN
            CREATE TABLE AmenityBookings (
                BookingId     INT NOT NULL PRIMARY KEY IDENTITY(1,1),
                AmenityId     INT NOT NULL REFERENCES Amenities(AmenityId),
                FlatId        INT NOT NULL REFERENCES Flats(FlatId),
                BookingDate   DATE NOT NULL,
                StartTime     TIME NULL,
                EndTime       TIME NULL,
                Status        NVARCHAR(20) NOT NULL DEFAULT 'Confirmed',
                AmountCharged DECIMAL(10,2) NULL,
                BookedAt      DATETIME2 NOT NULL DEFAULT GETUTCDATE()
            );
        END
        """);

    RunSql(_conn, """
        IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Staff' AND xtype='U')
        BEGIN
            CREATE TABLE Staff (
                StaffId      INT NOT NULL PRIMARY KEY IDENTITY(1,1),
                FullName     NVARCHAR(200) NOT NULL,
                Role         NVARCHAR(100) NOT NULL,
                PhoneNumber  NVARCHAR(20) NULL,
                Salary       DECIMAL(10,2) NULL,
                JoiningDate  DATE NULL,
                IsActive     BIT NOT NULL DEFAULT 1
            );
        END
        """);

    RunSql(_conn, """
        IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='StaffAttendance' AND xtype='U')
        BEGIN
            CREATE TABLE StaffAttendance (
                AttendanceId INT NOT NULL PRIMARY KEY IDENTITY(1,1),
                StaffId      INT NOT NULL REFERENCES Staff(StaffId),
                AttendanceDate DATE NOT NULL,
                CheckIn      DATETIME2 NULL,
                CheckOut     DATETIME2 NULL,
                Status       NVARCHAR(20) NOT NULL DEFAULT 'Present'
            );
        END
        """);

    RunSql(_conn, """
        IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Meetings' AND xtype='U')
        BEGIN
            CREATE TABLE Meetings (
                MeetingId    INT NOT NULL PRIMARY KEY IDENTITY(1,1),
                Title        NVARCHAR(200) NOT NULL,
                MeetingType  NVARCHAR(50) NOT NULL,
                ScheduledAt  DATETIME2 NOT NULL,
                Venue        NVARCHAR(200) NULL,
                Agenda       NVARCHAR(2000) NULL,
                Minutes      NVARCHAR(4000) NULL,
                Status       NVARCHAR(20) NOT NULL DEFAULT 'Scheduled',
                CreatedByUserId INT NOT NULL REFERENCES Users(UserId)
            );
        END
        """);

    RunSql(_conn, """
        IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Polls' AND xtype='U')
        BEGIN
            CREATE TABLE Polls (
                PollId       INT NOT NULL PRIMARY KEY IDENTITY(1,1),
                MeetingId    INT NULL REFERENCES Meetings(MeetingId),
                Question     NVARCHAR(500) NOT NULL,
                Options      NVARCHAR(2000) NULL,
                Status       NVARCHAR(20) NOT NULL DEFAULT 'Active',
                CreatedAt    DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
                ClosesAt     DATETIME2 NULL
            );
        END
        """);

    RunSql(_conn, """
        IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='PollVotes' AND xtype='U')
        BEGIN
            CREATE TABLE PollVotes (
                VoteId    INT NOT NULL PRIMARY KEY IDENTITY(1,1),
                PollId    INT NOT NULL REFERENCES Polls(PollId),
                FlatId    INT NOT NULL REFERENCES Flats(FlatId),
                OptionSelected NVARCHAR(200) NOT NULL,
                VotedAt   DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
                CONSTRAINT UQ_PollVote UNIQUE (PollId, FlatId)
            );
        END
        """);

    RunSql(_conn, """
        IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Documents' AND xtype='U')
        BEGIN
            CREATE TABLE Documents (
                DocumentId   INT NOT NULL PRIMARY KEY IDENTITY(1,1),
                Title        NVARCHAR(200) NOT NULL,
                Category     NVARCHAR(100) NULL,
                FilePath     NVARCHAR(500) NOT NULL,
                FileSize     BIGINT NULL,
                UploadedByUserId INT NOT NULL REFERENCES Users(UserId),
                UploadedAt   DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
                IsActive     BIT NOT NULL DEFAULT 1
            );
        END
        """);

    RunSql(_conn, """
        IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='AuditLogs' AND xtype='U')
        BEGIN
            CREATE TABLE AuditLogs (
                LogId        INT NOT NULL PRIMARY KEY IDENTITY(1,1),
                UserId       INT NULL REFERENCES Users(UserId),
                Action       NVARCHAR(100) NOT NULL,
                EntityType   NVARCHAR(100) NULL,
                EntityId     INT NULL,
                Description  NVARCHAR(1000) NULL,
                IPAddress    NVARCHAR(50) NULL,
                CreatedAt    DATETIME2 NOT NULL DEFAULT GETUTCDATE()
            );
        END
        """);

    RunSql(_conn, """
        IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='FundLedger' AND xtype='U')
        BEGIN
            CREATE TABLE FundLedger (
                EntryId      INT NOT NULL PRIMARY KEY IDENTITY(1,1),
                FundType     NVARCHAR(50) NOT NULL,
                EntryType    NVARCHAR(10) NOT NULL,
                Amount       DECIMAL(10,2) NOT NULL,
                Description  NVARCHAR(500) NULL,
                EntryDate    DATE NOT NULL,
                CreatedByUserId INT NULL REFERENCES Users(UserId),
                CreatedAt    DATETIME2 NOT NULL DEFAULT GETUTCDATE()
            );
        END
        """);

    RunSql(_conn, """
        IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='VehicleRegistrations' AND xtype='U')
        BEGIN
            CREATE TABLE VehicleRegistrations (
                VehicleId     INT NOT NULL PRIMARY KEY IDENTITY(1,1),
                FlatId        INT NOT NULL REFERENCES Flats(FlatId),
                ResidentId    INT NULL REFERENCES Residents(ResidentId),
                VehicleNumber NVARCHAR(30) NOT NULL,
                VehicleType   NVARCHAR(30) NOT NULL,
                Make          NVARCHAR(100) NULL,
                Model         NVARCHAR(100) NULL,
                Color         NVARCHAR(50) NULL,
                IsActive      BIT NOT NULL DEFAULT 1
            );
        END
        """);

    RunSql(_conn, """
        IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='ParkingSlots' AND xtype='U')
        BEGIN
            CREATE TABLE ParkingSlots (
                SlotId       INT NOT NULL PRIMARY KEY IDENTITY(1,1),
                SlotNumber   NVARCHAR(20) NOT NULL,
                SlotType     NVARCHAR(20) NOT NULL DEFAULT 'Covered',
                AssignedFlatId INT NULL REFERENCES Flats(FlatId),
                IsOccupied   BIT NOT NULL DEFAULT 0,
                IsActive     BIT NOT NULL DEFAULT 1
            );
        END
        """);

    // ── Society Settings ─────────────────────────────────────────
    RunSql(_conn, """
        IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='SocietySettings' AND xtype='U')
        BEGIN
            CREATE TABLE SocietySettings (
                SettingsId       INT           NOT NULL PRIMARY KEY DEFAULT 1,
                SocietyName      NVARCHAR(200) NOT NULL,
                Tagline          NVARCHAR(300) NULL,
                Address          NVARCHAR(500) NULL,
                City             NVARCHAR(100) NULL,
                State            NVARCHAR(100) NULL,
                Pincode          NVARCHAR(10)  NULL,
                ContactEmail     NVARCHAR(200) NULL,
                ContactPhone     NVARCHAR(20)  NULL,
                RegistrationNo   NVARCHAR(100) NULL,
                EstablishedYear  INT           NULL,
                LogoUrl          NVARCHAR(500) NULL,
                WebsiteUrl       NVARCHAR(500) NULL,
                UpdatedAt        DATETIME2     NOT NULL DEFAULT GETUTCDATE(),
                UpdatedByName    NVARCHAR(200) NULL
            );
            INSERT INTO SocietySettings (SettingsId, SocietyName, Tagline, Address, City, State, Pincode,
                ContactEmail, ContactPhone, RegistrationNo, EstablishedYear, UpdatedAt)
            VALUES (1, 'Mantra Monarch Society', 'Modern Living, Smart Management',
                'Survey No. 45/2, Hadapsar', 'Pune', 'Maharashtra', '411028',
                'admin@mantramonarch.in', '9876543210', 'MH-2019-COOP-4521', 2019, GETUTCDATE());
        END
        """);

    // ── PhaseId column on Users ───────────────────────────────────
    RunSql(_conn, """
        IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='Users' AND COLUMN_NAME='PhaseId')
        BEGIN
            ALTER TABLE Users ADD PhaseId INT NULL;
            ALTER TABLE Users ADD CONSTRAINT FK_Users_Phases FOREIGN KEY (PhaseId) REFERENCES Phases(PhaseId);
        END
        """);

    // ── Menus ─────────────────────────────────────────────────────
    RunSql(_conn, """
        IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Menus' AND xtype='U')
        BEGIN
            CREATE TABLE Menus (
                MenuId    INT           NOT NULL PRIMARY KEY,
                MenuKey   NVARCHAR(100) NOT NULL,
                MenuName  NVARCHAR(100) NOT NULL,
                Icon      NVARCHAR(100) NULL,
                MenuPath  NVARCHAR(200) NOT NULL,
                SortOrder INT           NOT NULL DEFAULT 0,
                IsActive  BIT           NOT NULL DEFAULT 1
            );
            INSERT INTO Menus (MenuId, MenuKey, MenuName, Icon, MenuPath, SortOrder) VALUES
            (1,  'dashboard',  'Dashboard',       'FiGrid',        '/dashboard',   1),
            (2,  'residents',  'Residents',       'FiUsers',       '/residents',   2),
            (3,  'financials', 'Financials',      'FiDollarSign',  '/financials',  3),
            (4,  'complaints', 'Complaints',      'FiAlertCircle', '/complaints',  4),
            (5,  'visitors',   'Visitors',        'FiUserCheck',   '/visitors',    5),
            (6,  'notices',    'Notice Board',    'FiBell',        '/notices',     6),
            (7,  'amenities',  'Amenities',       'FiStar',        '/amenities',   7),
            (8,  'parking',    'Parking',         'FiMapPin',      '/parking',     8),
            (9,  'staff',      'Staff & Vendors', 'FiBriefcase',   '/staff',       9),
            (10, 'meetings',   'Meetings',        'FiCalendar',    '/meetings',    10),
            (11, 'documents',  'Documents',       'FiFolder',      '/documents',   11),
            (12, 'security',   'Security',        'FiShield',      '/security',    12),
            (13, 'settings',   'Settings',        'FiSettings',    '/settings',    13),
            (14, 'admin',      'Administration',  'FiLock',        '/admin/users', 14);
        END
        """);

    // ── Role-Menu Permissions ─────────────────────────────────────
    RunSql(_conn, """
        IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='RoleMenuPermissions' AND xtype='U')
        BEGIN
            CREATE TABLE RoleMenuPermissions (
                PermissionId INT NOT NULL PRIMARY KEY IDENTITY(1,1),
                RoleId       INT NOT NULL,
                MenuId       INT NOT NULL,
                CONSTRAINT UQ_RoleMenu UNIQUE (RoleId, MenuId),
                CONSTRAINT FK_RMP_Roles FOREIGN KEY (RoleId) REFERENCES Roles(RoleId),
                CONSTRAINT FK_RMP_Menus FOREIGN KEY (MenuId) REFERENCES Menus(MenuId)
            );
            INSERT INTO RoleMenuPermissions (RoleId, MenuId) SELECT 1, MenuId FROM Menus;
            INSERT INTO RoleMenuPermissions (RoleId, MenuId) SELECT 2, MenuId FROM Menus WHERE MenuId <= 13;
            INSERT INTO RoleMenuPermissions (RoleId, MenuId) VALUES (3,1),(3,2),(3,4),(3,5),(3,6),(3,9);
            INSERT INTO RoleMenuPermissions (RoleId, MenuId) VALUES (4,1),(4,4),(4,6),(4,7),(4,10),(4,11);
            INSERT INTO RoleMenuPermissions (RoleId, MenuId) VALUES (5,1),(5,4),(5,6),(5,7),(5,10);
            INSERT INTO RoleMenuPermissions (RoleId, MenuId) VALUES (6,1),(6,5),(6,12);
            INSERT INTO RoleMenuPermissions (RoleId, MenuId) VALUES (7,1),(7,4);
            INSERT INTO RoleMenuPermissions (RoleId, MenuId) VALUES (8,1),(8,3),(8,11);
        END
        """);

    // ── New column migrations (existing installs) ─────────────────
    RunSql(_conn, "IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='Buildings' AND COLUMN_NAME='FacingDirection') ALTER TABLE Buildings ADD FacingDirection NVARCHAR(20) NULL;");
    RunSql(_conn, "IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='Flats' AND COLUMN_NAME='IsRefugeArea') ALTER TABLE Flats ADD IsRefugeArea BIT NOT NULL DEFAULT 0;");
    RunSql(_conn, "IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='Flats' AND COLUMN_NAME='SortOrder') ALTER TABLE Flats ADD SortOrder INT NOT NULL DEFAULT 1;");

    // Delete ground-floor flats (FloorNumber=1)
    RunSql(_conn, "IF EXISTS (SELECT 1 FROM Flats f JOIN Floors fl ON f.FloorId=fl.FloorId WHERE fl.FloorNumber=1) DELETE FROM Flats WHERE FloorId IN (SELECT FloorId FROM Floors WHERE FloorNumber = 1);");

    // Fix flat numbering: 1st Floor (FloorNumber=2) should be 1xx not 2xx
    RunSql(_conn, """
        IF EXISTS (SELECT 1 FROM Flats f JOIN Floors fl ON f.FloorId=fl.FloorId WHERE fl.FloorNumber=2 AND f.FlatNumber LIKE '2%')
        BEGIN
            UPDATE f SET
                f.FlatNumber = CAST((fl.FloorNumber-1)*100 + CAST(RIGHT(f.FlatNumber,1) AS INT) AS NVARCHAR(10)),
                f.FlatCode   = b.BuildingCode + '-' + CAST((fl.FloorNumber-1)*100 + CAST(RIGHT(f.FlatNumber,1) AS INT) AS NVARCHAR(10))
            FROM Flats f
            JOIN Floors fl ON f.FloorId = fl.FloorId
            JOIN Buildings b ON f.BuildingId = b.BuildingId
            WHERE fl.FloorNumber > 1;
        END
        """);

    // Update FlatType names (Duplex may not exist yet)
    RunSql(_conn, """
        IF NOT EXISTS (SELECT 1 FROM FlatTypes WHERE TypeName = 'Duplex')
            INSERT INTO FlatTypes (TypeName) VALUES ('Duplex');
        """);

    // MaintenanceRateConfigs table
    RunSql(_conn, """
        IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='MaintenanceRateConfigs' AND xtype='U')
        BEGIN
            CREATE TABLE MaintenanceRateConfigs (
                RateId        INT NOT NULL PRIMARY KEY IDENTITY(1,1),
                FlatTypeId    INT NOT NULL,
                AreaSqFt      DECIMAL(8,2) NOT NULL,
                MonthlyAmount DECIMAL(10,2) NOT NULL,
                IsActive      BIT NOT NULL DEFAULT 1,
                UpdatedAt     DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
                CONSTRAINT FK_MRC_FlatType FOREIGN KEY (FlatTypeId) REFERENCES FlatTypes(FlatTypeId)
            );
            INSERT INTO MaintenanceRateConfigs (FlatTypeId, AreaSqFt, MonthlyAmount)
            VALUES
                ((SELECT FlatTypeId FROM FlatTypes WHERE TypeName='2BHK'),   684.91, 1370.00),
                ((SELECT FlatTypeId FROM FlatTypes WHERE TypeName='3BHK'),   872.64, 1745.00),
                ((SELECT FlatTypeId FROM FlatTypes WHERE TypeName='Duplex'), 1271.44, 2543.00);
        END
        """);

    // Legacy: Direction column removed (dropped in prior cleanup)

    // ── Seed Floors (5 buildings × 20 floors = 100 rows) ─────────
    RunSql(_conn, """
        IF NOT EXISTS (SELECT 1 FROM Floors)
        BEGIN
            DECLARE @b INT = 1;
            WHILE @b <= 5
            BEGIN
                DECLARE @f INT = 1;
                WHILE @f <= 20
                BEGIN
                    DECLARE @lbl NVARCHAR(50);
                    SET @lbl = CASE @f
                        WHEN 1 THEN 'Ground Floor'
                        WHEN 2 THEN '1st Floor'
                        WHEN 3 THEN '2nd Floor'
                        WHEN 4 THEN '3rd Floor'
                        ELSE CAST(@f - 1 AS NVARCHAR(5)) + 'th Floor'
                    END;
                    INSERT INTO Floors (BuildingId, FloorNumber, FloorLabel)
                    VALUES (@b, @f, @lbl);
                    SET @f = @f + 1;
                END
                SET @b = @b + 1;
            END
        END
        """);

    // ── Seed Flats (100 floors × 4 flats = 400 rows) ─────────────
    RunSql(_conn, """
        IF NOT EXISTS (SELECT 1 FROM Flats)
        BEGIN
            DECLARE @fId INT, @floorNum INT, @bId INT, @bCode NVARCHAR(10);
            DECLARE @idx INT, @ftId INT, @fNum NVARCHAR(20), @fCode NVARCHAR(50);

            DECLARE floor_cur CURSOR FOR
                SELECT fl.FloorId, fl.FloorNumber, b.BuildingId, b.BuildingCode
                FROM Floors fl JOIN Buildings b ON fl.BuildingId = b.BuildingId
                ORDER BY b.BuildingId, fl.FloorNumber;

            OPEN floor_cur;
            FETCH NEXT FROM floor_cur INTO @fId, @floorNum, @bId, @bCode;
            WHILE @@FETCH_STATUS = 0
            BEGIN
                SET @idx = 1;
                WHILE @idx <= 4
                BEGIN
                    SET @ftId  = CASE WHEN @idx <= 2 THEN 1 ELSE 2 END;
                    SET @fNum  = CAST(@floorNum * 100 + @idx AS NVARCHAR(20));
                    SET @fCode = @bCode + '-' + @fNum;
                    INSERT INTO Flats (FloorId, BuildingId, FlatNumber, FlatCode, FlatTypeId, OccupancyStatus, IsActive)
                    VALUES (@fId, @bId, @fNum, @fCode, @ftId, 'Vacant', 1);
                    SET @idx = @idx + 1;
                END
                FETCH NEXT FROM floor_cur INTO @fId, @floorNum, @bId, @bCode;
            END
            CLOSE floor_cur;
            DEALLOCATE floor_cur;
        END
        """);

    // Fix superadmin password
    RunSql(_conn, "UPDATE Users SET PasswordHash='$2a$11$ChLvserCUMZJc6xP0uJlNe60md3sD4FctpYc8IxFXfqd.r7bopaM2' WHERE PhoneNumber='9999999999' AND PasswordHash NOT LIKE '$2a$11$ChLv%';");

    // Seed / fix phase admin users
    RunSql(_conn, """
        IF NOT EXISTS (SELECT 1 FROM Users WHERE PhoneNumber='9000000001')
        BEGIN
            INSERT INTO Users (RoleId, PhaseId, FullName, Email, PhoneNumber, PasswordHash, IsActive, CreatedAt, UpdatedAt)
            VALUES (2, 1, 'Phase 1 Admin', 'phase1admin@mantramonarch.in', '9000000001',
                '$2a$11$h.OpfuiOzvU3ykMKkU.iueQV.uPFlkoS2e89LVoaRYSVZkYvrkKfe', 1, GETUTCDATE(), GETUTCDATE());
        END
        ELSE
        BEGIN
            UPDATE Users SET PasswordHash='$2a$11$h.OpfuiOzvU3ykMKkU.iueQV.uPFlkoS2e89LVoaRYSVZkYvrkKfe'
            WHERE PhoneNumber='9000000001';
        END
        IF NOT EXISTS (SELECT 1 FROM Users WHERE PhoneNumber='9000000002')
        BEGIN
            INSERT INTO Users (RoleId, PhaseId, FullName, Email, PhoneNumber, PasswordHash, IsActive, CreatedAt, UpdatedAt)
            VALUES (2, 2, 'Phase 2 Admin', 'phase2admin@mantramonarch.in', '9000000002',
                '$2a$11$B/lBx1uObZ3CFVk.0J0j9eVCo/A3u2xUTA3e909NznLND7A74Uqiq', 1, GETUTCDATE(), GETUTCDATE());
        END
        ELSE
        BEGIN
            UPDATE Users SET PasswordHash='$2a$11$B/lBx1uObZ3CFVk.0J0j9eVCo/A3u2xUTA3e909NznLND7A74Uqiq'
            WHERE PhoneNumber='9000000002';
        END
        IF NOT EXISTS (SELECT 1 FROM Users WHERE PhoneNumber='9000000003')
        BEGIN
            INSERT INTO Users (RoleId, PhaseId, FullName, Email, PhoneNumber, PasswordHash, IsActive, CreatedAt, UpdatedAt)
            VALUES (2, 3, 'Phase 3 Admin', 'phase3admin@mantramonarch.in', '9000000003',
                '$2a$11$UEIzrDxdMy1gVInj3DtRWufhrhqItRRgN4LDkd8.O9kJq/bIzGGMa', 1, GETUTCDATE(), GETUTCDATE());
        END
        ELSE
        BEGIN
            UPDATE Users SET PasswordHash='$2a$11$UEIzrDxdMy1gVInj3DtRWufhrhqItRRgN4LDkd8.O9kJq/bIzGGMa'
            WHERE PhoneNumber='9000000003';
        END
        """);

    Console.WriteLine("[STARTUP] All migrations complete.");

    // ── Residents extended fields ──────────────────────────────────
    RunSql(_conn, "IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='Residents' AND COLUMN_NAME='CountryCode') ALTER TABLE Residents ADD CountryCode NVARCHAR(10) NULL DEFAULT '+91';");
    RunSql(_conn, "IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='Residents' AND COLUMN_NAME='SecondaryPhone') ALTER TABLE Residents ADD SecondaryPhone NVARCHAR(20) NULL;");
    RunSql(_conn, "IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='Residents' AND COLUMN_NAME='SecondaryCountryCode') ALTER TABLE Residents ADD SecondaryCountryCode NVARCHAR(10) NULL DEFAULT '+91';");
    RunSql(_conn, "IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='Residents' AND COLUMN_NAME='WhatsAppNumber') ALTER TABLE Residents ADD WhatsAppNumber NVARCHAR(20) NULL;");
    RunSql(_conn, "IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='Residents' AND COLUMN_NAME='WhatsAppCountryCode') ALTER TABLE Residents ADD WhatsAppCountryCode NVARCHAR(10) NULL DEFAULT '+91';");
    RunSql(_conn, "IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='Residents' AND COLUMN_NAME='DateOfBirth') ALTER TABLE Residents ADD DateOfBirth DATE NULL;");
    RunSql(_conn, "IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='Residents' AND COLUMN_NAME='AadhaarNumber') ALTER TABLE Residents ADD AadhaarNumber NVARCHAR(20) NULL;");
    RunSql(_conn, "IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='Residents' AND COLUMN_NAME='PanNumber') ALTER TABLE Residents ADD PanNumber NVARCHAR(20) NULL;");
    RunSql(_conn, "IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='Residents' AND COLUMN_NAME='Profession') ALTER TABLE Residents ADD Profession NVARCHAR(100) NULL;");
    RunSql(_conn, "IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='Residents' AND COLUMN_NAME='PermanentAddress') ALTER TABLE Residents ADD PermanentAddress NVARCHAR(500) NULL;");
    RunSql(_conn, "IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='Residents' AND COLUMN_NAME='IsNRI') ALTER TABLE Residents ADD IsNRI BIT NOT NULL DEFAULT 0;");
    RunSql(_conn, "IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='Residents' AND COLUMN_NAME='Nationality') ALTER TABLE Residents ADD Nationality NVARCHAR(100) NULL DEFAULT 'Indian';");
    RunSql(_conn, "IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='Residents' AND COLUMN_NAME='MonthlyRent') ALTER TABLE Residents ADD MonthlyRent DECIMAL(10,2) NULL;");
    RunSql(_conn, "IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='Residents' AND COLUMN_NAME='SecurityDeposit') ALTER TABLE Residents ADD SecurityDeposit DECIMAL(10,2) NULL;");
    RunSql(_conn, "IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='Residents' AND COLUMN_NAME='MoveOutReason') ALTER TABLE Residents ADD MoveOutReason NVARCHAR(200) NULL;");
    RunSql(_conn, "IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='Residents' AND COLUMN_NAME='Notes') ALTER TABLE Residents ADD Notes NVARCHAR(1000) NULL;");
    RunSql(_conn, "IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='Residents' AND COLUMN_NAME='OwnerName') ALTER TABLE Residents ADD OwnerName NVARCHAR(200) NULL;");
    RunSql(_conn, "IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='Residents' AND COLUMN_NAME='OwnerPhone') ALTER TABLE Residents ADD OwnerPhone NVARCHAR(20) NULL;");
    RunSql(_conn, "IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='Residents' AND COLUMN_NAME='OwnerCountryCode') ALTER TABLE Residents ADD OwnerCountryCode NVARCHAR(10) NULL DEFAULT '+91';");
    RunSql(_conn, "IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='Residents' AND COLUMN_NAME='OwnerEmail') ALTER TABLE Residents ADD OwnerEmail NVARCHAR(200) NULL;");
    RunSql(_conn, "IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='Residents' AND COLUMN_NAME='OwnerAadhaar') ALTER TABLE Residents ADD OwnerAadhaar NVARCHAR(20) NULL;");
    RunSql(_conn, "IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='Residents' AND COLUMN_NAME='OwnerPan') ALTER TABLE Residents ADD OwnerPan NVARCHAR(20) NULL;");

    // ── ResidentDocuments table ────────────────────────────────────
    RunSql(_conn, """
        IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='ResidentDocuments' AND xtype='U')
        BEGIN
            CREATE TABLE ResidentDocuments (
                DocumentId   INT NOT NULL PRIMARY KEY IDENTITY(1,1),
                ResidentId   INT NOT NULL REFERENCES Residents(ResidentId),
                DocumentType NVARCHAR(50) NOT NULL DEFAULT 'Other',
                DocumentName NVARCHAR(200) NOT NULL,
                FilePath     NVARCHAR(500) NULL,
                FileSize     BIGINT NULL,
                Notes        NVARCHAR(500) NULL,
                UploadedAt   DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
                IsActive     BIT NOT NULL DEFAULT 1
            );
        END
        """);

    Console.WriteLine("[STARTUP] Resident schema extensions applied.");
}
catch (Exception ex) { Console.WriteLine($"[STARTUP ERROR] {ex.Message}"); }

app.Run();