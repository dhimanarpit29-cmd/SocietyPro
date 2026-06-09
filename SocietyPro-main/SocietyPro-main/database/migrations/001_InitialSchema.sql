-- =============================================================
--  SocietyPro – Full MSSQL Schema
--  001_InitialSchema.sql
-- =============================================================

USE master;
GO
IF DB_ID('SocietyProDB') IS NULL
    CREATE DATABASE SocietyProDB;
GO
USE SocietyProDB;
GO

SET QUOTED_IDENTIFIER ON;
SET ANSI_NULLS ON;
GO

-- ─────────────────────────────────────────
--  SECTION 1 – LOOKUP / REFERENCE TABLES
-- ─────────────────────────────────────────

CREATE TABLE Roles (
    RoleId      INT PRIMARY KEY IDENTITY,
    RoleName    NVARCHAR(50)  NOT NULL UNIQUE,   -- SuperAdmin, CommitteeAdmin, BuildingAdmin, Owner, Tenant, Guard, Staff, Accountant
    Description NVARCHAR(200) NULL
);

CREATE TABLE FlatTypes (
    FlatTypeId  INT PRIMARY KEY IDENTITY,
    TypeName    NVARCHAR(20) NOT NULL UNIQUE,    -- 2BHK, 3BHK
    AreaSqFt    DECIMAL(8,2) NULL
);

CREATE TABLE ComplaintCategories (
    CategoryId   INT PRIMARY KEY IDENTITY,
    CategoryName NVARCHAR(50) NOT NULL UNIQUE,   -- Plumbing, Electrical, Lift, Civil, Housekeeping, Security, Other
    DefaultSLAHours INT NOT NULL DEFAULT 24
);

CREATE TABLE AmenityTypes (
    AmenityTypeId INT PRIMARY KEY IDENTITY,
    Name          NVARCHAR(50) NOT NULL,          -- Swimming Pool, Gym, Clubhouse, Badminton Court, ...
    OpenTime      TIME NULL,
    CloseTime     TIME NULL,
    BookingFeePerSlot DECIMAL(10,2) NOT NULL DEFAULT 0,
    SlotDurationMinutes INT NOT NULL DEFAULT 60,
    RequiresBooking BIT NOT NULL DEFAULT 1,
    IsActive      BIT NOT NULL DEFAULT 1
);

CREATE TABLE DocumentCategories (
    CategoryId   INT PRIMARY KEY IDENTITY,
    CategoryName NVARCHAR(80) NOT NULL UNIQUE    -- Society Bylaws, Financial Reports, MOM, NOC, Govt Records, Vendor Contracts
);

-- ─────────────────────────────────────────
--  SECTION 2 – PROPERTY HIERARCHY
-- ─────────────────────────────────────────

CREATE TABLE Phases (
    PhaseId     INT PRIMARY KEY IDENTITY,
    PhaseName   NVARCHAR(50) NOT NULL,           -- Phase 1, Phase 2, Phase 3
    PhaseCode   NVARCHAR(10) NOT NULL UNIQUE,
    CreatedAt   DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);

CREATE TABLE Buildings (
    BuildingId   INT PRIMARY KEY IDENTITY,
    PhaseId      INT NOT NULL REFERENCES Phases(PhaseId),
    BuildingCode NVARCHAR(10) NOT NULL UNIQUE,   -- A1, A2, A3, A4, A5
    BuildingName NVARCHAR(100) NOT NULL,
    TotalFloors  INT NOT NULL DEFAULT 20,
    IsActive     BIT NOT NULL DEFAULT 1,
    CreatedAt    DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);

CREATE TABLE Floors (
    FloorId    INT PRIMARY KEY IDENTITY,
    BuildingId INT NOT NULL REFERENCES Buildings(BuildingId),
    FloorNumber INT NOT NULL,               -- 1 to 20
    FloorLabel  NVARCHAR(20) NOT NULL,      -- "1st Floor", "Ground", etc.
    UNIQUE (BuildingId, FloorNumber)
);

CREATE TABLE Flats (
    FlatId       INT PRIMARY KEY IDENTITY,
    FloorId      INT NOT NULL REFERENCES Floors(FloorId),
    BuildingId   INT NOT NULL REFERENCES Buildings(BuildingId),
    FlatNumber   NVARCHAR(20) NOT NULL,     -- e.g. "1204"
    FlatCode     NVARCHAR(20) NOT NULL UNIQUE, -- e.g. "A1-1204"
    FlatTypeId   INT NOT NULL REFERENCES FlatTypes(FlatTypeId),
    AreaSqFt     DECIMAL(8,2) NULL,
    OccupancyStatus NVARCHAR(20) NOT NULL DEFAULT 'Vacant'
        CHECK (OccupancyStatus IN ('Owner-Occupied','Tenant-Occupied','Vacant')),
    MaintenanceAmountMonthly DECIMAL(10,2) NOT NULL DEFAULT 0,
    IsActive     BIT NOT NULL DEFAULT 1,
    CreatedAt    DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
    UNIQUE (FloorId, FlatNumber)
);

-- ─────────────────────────────────────────
--  SECTION 3 – USERS & RESIDENTS
-- ─────────────────────────────────────────

CREATE TABLE Users (
    UserId        INT PRIMARY KEY IDENTITY,
    RoleId        INT NOT NULL REFERENCES Roles(RoleId),
    FullName      NVARCHAR(150) NOT NULL,
    Email         NVARCHAR(200) NULL UNIQUE,
    PhoneNumber   NVARCHAR(20)  NOT NULL UNIQUE,
    PasswordHash  NVARCHAR(512) NOT NULL,
    AadhaarNumber NVARCHAR(20)  NULL,
    PANNumber     NVARCHAR(20)  NULL,
    ProfilePhoto  NVARCHAR(500) NULL,
    IsActive      BIT NOT NULL DEFAULT 1,
    LastLogin     DATETIME2 NULL,
    CreatedAt     DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
    UpdatedAt     DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);

CREATE TABLE Residents (
    ResidentId     INT PRIMARY KEY IDENTITY,
    UserId         INT NOT NULL REFERENCES Users(UserId),
    FlatId         INT NOT NULL REFERENCES Flats(FlatId),
    ResidentType   NVARCHAR(20) NOT NULL CHECK (ResidentType IN ('Owner','Tenant')),
    MoveInDate     DATE NOT NULL,
    MoveOutDate    DATE NULL,
    LeaseStartDate DATE NULL,
    LeaseEndDate   DATE NULL,
    IsCurrentResident BIT NOT NULL DEFAULT 1,
    EmergencyContact  NVARCHAR(150) NULL,
    EmergencyPhone    NVARCHAR(20) NULL,
    FamilyMembers     INT NOT NULL DEFAULT 1,
    CreatedAt      DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);

CREATE TABLE Vehicles (
    VehicleId       INT PRIMARY KEY IDENTITY,
    ResidentId      INT NOT NULL REFERENCES Residents(ResidentId),
    RegistrationNo  NVARCHAR(30) NOT NULL UNIQUE,
    VehicleType     NVARCHAR(20) NOT NULL CHECK (VehicleType IN ('Car','Motorcycle','Bicycle','EV','Other')),
    Make            NVARCHAR(50) NULL,
    Model           NVARCHAR(50) NULL,
    Color           NVARCHAR(30) NULL,
    IsActive        BIT NOT NULL DEFAULT 1,
    CreatedAt       DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);

-- ─────────────────────────────────────────
--  SECTION 4 – FINANCIALS
-- ─────────────────────────────────────────

CREATE TABLE MaintenanceBills (
    BillId       INT PRIMARY KEY IDENTITY,
    FlatId       INT NOT NULL REFERENCES Flats(FlatId),
    BillMonth    NVARCHAR(7) NOT NULL,  -- "2026-04"
    Amount       DECIMAL(10,2) NOT NULL,
    PenaltyAmount DECIMAL(10,2) NOT NULL DEFAULT 0,
    TotalAmount  AS (Amount + PenaltyAmount) PERSISTED,
    DueDate      DATE NOT NULL,
    BillStatus   NVARCHAR(20) NOT NULL DEFAULT 'Pending'
        CHECK (BillStatus IN ('Pending','Paid','Overdue','Waived')),
    GeneratedAt  DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
    GeneratedBy  INT NULL REFERENCES Users(UserId),
    UNIQUE (FlatId, BillMonth)
);

CREATE TABLE Payments (
    PaymentId     INT PRIMARY KEY IDENTITY,
    BillId        INT NOT NULL REFERENCES MaintenanceBills(BillId),
    FlatId        INT NOT NULL REFERENCES Flats(FlatId),
    ResidentId    INT NULL REFERENCES Residents(ResidentId),
    AmountPaid    DECIMAL(10,2) NOT NULL,
    PaymentMode   NVARCHAR(20) NOT NULL CHECK (PaymentMode IN ('UPI','NEFT','RTGS','Card','Cash','Cheque')),
    TransactionRef NVARCHAR(100) NULL,
    PaidAt        DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
    ReceivedBy    INT NULL REFERENCES Users(UserId),
    ReceiptNumber NVARCHAR(50) NOT NULL UNIQUE,
    Notes         NVARCHAR(300) NULL
);

CREATE TABLE Expenses (
    ExpenseId    INT PRIMARY KEY IDENTITY,
    Category     NVARCHAR(50) NOT NULL,    -- Security, Housekeeping, Utilities, Repair, Admin
    Description  NVARCHAR(300) NOT NULL,
    Amount       DECIMAL(10,2) NOT NULL,
    ExpenseDate  DATE NOT NULL,
    VendorName   NVARCHAR(150) NULL,
    InvoiceRef   NVARCHAR(100) NULL,
    ApprovedBy   INT NULL REFERENCES Users(UserId),
    CreatedBy    INT NOT NULL REFERENCES Users(UserId),
    CreatedAt    DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);

CREATE TABLE FundLedger (
    LedgerEntryId INT PRIMARY KEY IDENTITY,
    FundType      NVARCHAR(30) NOT NULL CHECK (FundType IN ('Maintenance','Sinking','Corpus','Reserve')),
    EntryType     NVARCHAR(10) NOT NULL CHECK (EntryType IN ('Credit','Debit')),
    Amount        DECIMAL(12,2) NOT NULL,
    Balance       DECIMAL(12,2) NOT NULL,
    ReferenceType NVARCHAR(50) NULL,       -- 'Payment', 'Expense', 'Transfer'
    ReferenceId   INT NULL,
    Narration     NVARCHAR(300) NOT NULL,
    EntryDate     DATE NOT NULL,
    CreatedBy     INT NOT NULL REFERENCES Users(UserId),
    CreatedAt     DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);

-- ─────────────────────────────────────────
--  SECTION 5 – COMPLAINTS & HELPDESK
-- ─────────────────────────────────────────

CREATE TABLE Complaints (
    ComplaintId     INT PRIMARY KEY IDENTITY,
    TicketNumber    NVARCHAR(20) NOT NULL UNIQUE,  -- #CMP-0841
    RaisedByUserId  INT NOT NULL REFERENCES Users(UserId),
    FlatId          INT NULL REFERENCES Flats(FlatId),  -- NULL for common area
    BuildingId      INT NULL REFERENCES Buildings(BuildingId),
    CategoryId      INT NOT NULL REFERENCES ComplaintCategories(CategoryId),
    Title           NVARCHAR(200) NOT NULL,
    Description     NVARCHAR(1000) NOT NULL,
    Priority        NVARCHAR(10) NOT NULL DEFAULT 'Medium'
        CHECK (Priority IN ('Low','Medium','High','Critical')),
    Status          NVARCHAR(20) NOT NULL DEFAULT 'Open'
        CHECK (Status IN ('Open','InProgress','Resolved','Closed','Cancelled')),
    AssignedToUserId INT NULL REFERENCES Users(UserId),
    AssignedAt      DATETIME2 NULL,
    ResolvedAt      DATETIME2 NULL,
    ClosedAt        DATETIME2 NULL,
    ResolutionNotes NVARCHAR(1000) NULL,
    Rating          INT NULL CHECK (Rating BETWEEN 1 AND 5),
    RaisedAt        DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
    DueAt           DATETIME2 NULL,
    UpdatedAt       DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);

CREATE TABLE ComplaintComments (
    CommentId    INT PRIMARY KEY IDENTITY,
    ComplaintId  INT NOT NULL REFERENCES Complaints(ComplaintId),
    UserId       INT NOT NULL REFERENCES Users(UserId),
    Comment      NVARCHAR(1000) NOT NULL,
    CreatedAt    DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);

-- ─────────────────────────────────────────
--  SECTION 6 – VISITOR MANAGEMENT
-- ─────────────────────────────────────────

CREATE TABLE Visitors (
    VisitorId      INT PRIMARY KEY IDENTITY,
    FullName       NVARCHAR(150) NOT NULL,
    PhoneNumber    NVARCHAR(20) NULL,
    PhotoUrl       NVARCHAR(500) NULL,
    IsBlacklisted  BIT NOT NULL DEFAULT 0,
    BlacklistReason NVARCHAR(300) NULL,
    CreatedAt      DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);

CREATE TABLE VisitorPasses (
    PassId         INT PRIMARY KEY IDENTITY,
    VisitorId      INT NOT NULL REFERENCES Visitors(VisitorId),
    HostFlatId     INT NOT NULL REFERENCES Flats(FlatId),
    HostResidentId INT NOT NULL REFERENCES Residents(ResidentId),
    Purpose        NVARCHAR(100) NOT NULL,
    ValidFrom      DATETIME2 NOT NULL,
    ValidTo        DATETIME2 NOT NULL,
    PassCode       NVARCHAR(20) NOT NULL UNIQUE,    -- QR/OTP code
    IsUsed         BIT NOT NULL DEFAULT 0,
    CreatedAt      DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);

CREATE TABLE VisitorLogs (
    LogId          INT PRIMARY KEY IDENTITY,
    VisitorId      INT NOT NULL REFERENCES Visitors(VisitorId),
    PassId         INT NULL REFERENCES VisitorPasses(PassId),
    HostFlatId     INT NOT NULL REFERENCES Flats(FlatId),
    Purpose        NVARCHAR(100) NOT NULL,
    VisitorType    NVARCHAR(20) NOT NULL CHECK (VisitorType IN ('PreApproved','WalkIn','Delivery','Cab','Staff')),
    VehicleNumber  NVARCHAR(30) NULL,
    EntryTime      DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
    ExitTime       DATETIME2 NULL,
    EntryGate      NVARCHAR(20) NULL,
    LoggedByUserId INT NOT NULL REFERENCES Users(UserId),
    IsInsidePremise BIT NOT NULL DEFAULT 1
);

-- ─────────────────────────────────────────
--  SECTION 7 – NOTICES / ANNOUNCEMENTS
-- ─────────────────────────────────────────

CREATE TABLE Notices (
    NoticeId      INT PRIMARY KEY IDENTITY,
    Title         NVARCHAR(200) NOT NULL,
    Content       NVARCHAR(MAX) NOT NULL,
    Category      NVARCHAR(30) NOT NULL CHECK (Category IN ('General','Urgent','Financial','Maintenance','Event','Other')),
    TargetScope   NVARCHAR(20) NOT NULL CHECK (TargetScope IN ('Society','Phase','Building','Floor','Flat')),
    TargetPhaseId     INT NULL REFERENCES Phases(PhaseId),
    TargetBuildingId  INT NULL REFERENCES Buildings(BuildingId),
    TargetFloorId     INT NULL REFERENCES Floors(FloorId),
    TargetFlatId      INT NULL REFERENCES Flats(FlatId),
    SendPush      BIT NOT NULL DEFAULT 1,
    SendSMS       BIT NOT NULL DEFAULT 1,
    SendEmail     BIT NOT NULL DEFAULT 0,
    PublishedAt   DATETIME2 NULL,
    ExpiresAt     DATETIME2 NULL,
    IsActive      BIT NOT NULL DEFAULT 1,
    CreatedBy     INT NOT NULL REFERENCES Users(UserId),
    CreatedAt     DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);

CREATE TABLE NoticeViews (
    ViewId     INT PRIMARY KEY IDENTITY,
    NoticeId   INT NOT NULL REFERENCES Notices(NoticeId),
    UserId     INT NOT NULL REFERENCES Users(UserId),
    ViewedAt   DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
    UNIQUE (NoticeId, UserId)
);

-- ─────────────────────────────────────────
--  SECTION 8 – AMENITY BOOKINGS
-- ─────────────────────────────────────────

CREATE TABLE Amenities (
    AmenityId     INT PRIMARY KEY IDENTITY,
    AmenityTypeId INT NOT NULL REFERENCES AmenityTypes(AmenityTypeId),
    BuildingId    INT NULL REFERENCES Buildings(BuildingId), -- NULL = society-wide
    Name          NVARCHAR(100) NOT NULL,
    Capacity      INT NULL,
    IsActive      BIT NOT NULL DEFAULT 1
);

CREATE TABLE AmenityBookings (
    BookingId     INT PRIMARY KEY IDENTITY,
    AmenityId     INT NOT NULL REFERENCES Amenities(AmenityId),
    FlatId        INT NOT NULL REFERENCES Flats(FlatId),
    ResidentId    INT NOT NULL REFERENCES Residents(ResidentId),
    BookingDate   DATE NOT NULL,
    SlotStart     TIME NOT NULL,
    SlotEnd       TIME NOT NULL,
    Status        NVARCHAR(20) NOT NULL DEFAULT 'Confirmed'
        CHECK (Status IN ('Confirmed','Cancelled','Completed','NoShow')),
    AmountCharged DECIMAL(10,2) NOT NULL DEFAULT 0,
    PaymentId     INT NULL REFERENCES Payments(PaymentId),
    Notes         NVARCHAR(300) NULL,
    CancelledAt   DATETIME2 NULL,
    CancelledBy   INT NULL REFERENCES Users(UserId),
    CreatedAt     DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
    UNIQUE (AmenityId, BookingDate, SlotStart)
);

-- ─────────────────────────────────────────
--  SECTION 9 – PARKING
-- ─────────────────────────────────────────

CREATE TABLE ParkingSlots (
    SlotId        INT PRIMARY KEY IDENTITY,
    BuildingId    INT NOT NULL REFERENCES Buildings(BuildingId),
    SlotCode      NVARCHAR(20) NOT NULL UNIQUE,  -- A001, B001, EV001
    Zone          NVARCHAR(20) NOT NULL CHECK (Zone IN ('Covered','Open','Visitor','EV')),
    Level         NVARCHAR(20) NULL,             -- Ground, Basement 1
    IsActive      BIT NOT NULL DEFAULT 1
);

CREATE TABLE ParkingAssignments (
    AssignmentId  INT PRIMARY KEY IDENTITY,
    SlotId        INT NOT NULL REFERENCES ParkingSlots(SlotId),
    FlatId        INT NULL REFERENCES Flats(FlatId),     -- NULL = visitor
    VehicleId     INT NULL REFERENCES Vehicles(VehicleId),
    AssignmentType NVARCHAR(10) NOT NULL CHECK (AssignmentType IN ('Resident','Visitor','Blocked')),
    AssignedFrom  DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
    AssignedTo    DATETIME2 NULL,                        -- NULL = permanent
    IsActive      BIT NOT NULL DEFAULT 1,
    AssignedBy    INT NOT NULL REFERENCES Users(UserId),
    CreatedAt     DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);

-- ─────────────────────────────────────────
--  SECTION 10 – STAFF & VENDORS
-- ─────────────────────────────────────────

CREATE TABLE Staff (
    StaffId       INT PRIMARY KEY IDENTITY,
    UserId        INT NOT NULL REFERENCES Users(UserId),
    StaffRole     NVARCHAR(50) NOT NULL,         -- SecurityGuard, Housekeeper, Plumber, Electrician, Gardener, Manager
    BuildingId    INT NULL REFERENCES Buildings(BuildingId),  -- NULL = society-wide
    ShiftStart    TIME NULL,
    ShiftEnd      TIME NULL,
    GateAssigned  NVARCHAR(20) NULL,
    MonthlySalary DECIMAL(10,2) NULL,
    JoiningDate   DATE NOT NULL,
    IsActive      BIT NOT NULL DEFAULT 1
);

CREATE TABLE StaffAttendance (
    AttendanceId  INT PRIMARY KEY IDENTITY,
    StaffId       INT NOT NULL REFERENCES Staff(StaffId),
    AttendanceDate DATE NOT NULL,
    CheckIn       DATETIME2 NULL,
    CheckOut      DATETIME2 NULL,
    Status        NVARCHAR(20) NOT NULL DEFAULT 'Present'
        CHECK (Status IN ('Present','Absent','HalfDay','OnLeave')),
    Notes         NVARCHAR(200) NULL,
    UNIQUE (StaffId, AttendanceDate)
);

CREATE TABLE Vendors (
    VendorId      INT PRIMARY KEY IDENTITY,
    VendorName    NVARCHAR(150) NOT NULL,
    ServiceType   NVARCHAR(80) NOT NULL,     -- Lift Maintenance, CCTV, Pest Control, Landscaping
    ContactPerson NVARCHAR(100) NULL,
    PhoneNumber   NVARCHAR(20) NULL,
    Email         NVARCHAR(200) NULL,
    ContractStart DATE NULL,
    ContractEnd   DATE NULL,
    AMCAmount     DECIMAL(12,2) NULL,
    Documents     NVARCHAR(500) NULL,
    IsActive      BIT NOT NULL DEFAULT 1,
    CreatedAt     DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);

CREATE TABLE WorkOrders (
    WorkOrderId   INT PRIMARY KEY IDENTITY,
    ComplaintId   INT NULL REFERENCES Complaints(ComplaintId),
    VendorId      INT NULL REFERENCES Vendors(VendorId),
    StaffId       INT NULL REFERENCES Staff(StaffId),
    Title         NVARCHAR(200) NOT NULL,
    Description   NVARCHAR(1000) NOT NULL,
    ScheduledDate DATE NULL,
    CompletedAt   DATETIME2 NULL,
    Status        NVARCHAR(20) NOT NULL DEFAULT 'Pending'
        CHECK (Status IN ('Pending','InProgress','Completed','Cancelled')),
    EstimatedCost DECIMAL(10,2) NULL,
    ActualCost    DECIMAL(10,2) NULL,
    CreatedBy     INT NOT NULL REFERENCES Users(UserId),
    CreatedAt     DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);

-- ─────────────────────────────────────────
--  SECTION 11 – MEETINGS & VOTING
-- ─────────────────────────────────────────

CREATE TABLE Meetings (
    MeetingId     INT PRIMARY KEY IDENTITY,
    Title         NVARCHAR(200) NOT NULL,
    MeetingType   NVARCHAR(30) NOT NULL CHECK (MeetingType IN ('AGM','EGM','Committee','Emergency')),
    ScheduledAt   DATETIME2 NOT NULL,
    EndAt         DATETIME2 NULL,
    Venue         NVARCHAR(200) NOT NULL,
    TargetScope   NVARCHAR(20) NOT NULL DEFAULT 'Society',
    Status        NVARCHAR(20) NOT NULL DEFAULT 'Scheduled'
        CHECK (Status IN ('Scheduled','InProgress','Completed','Cancelled')),
    MinutesDoc    NVARCHAR(500) NULL,
    CreatedBy     INT NOT NULL REFERENCES Users(UserId),
    CreatedAt     DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);

CREATE TABLE MeetingAgendas (
    AgendaId      INT PRIMARY KEY IDENTITY,
    MeetingId     INT NOT NULL REFERENCES Meetings(MeetingId),
    ItemOrder     INT NOT NULL,
    AgendaItem    NVARCHAR(300) NOT NULL,
    Notes         NVARCHAR(1000) NULL
);

CREATE TABLE MeetingAttendance (
    AttendanceId  INT PRIMARY KEY IDENTITY,
    MeetingId     INT NOT NULL REFERENCES Meetings(MeetingId),
    UserId        INT NOT NULL REFERENCES Users(UserId),
    AttendedAt    DATETIME2 NULL,
    Status        NVARCHAR(20) NOT NULL DEFAULT 'Invited'
        CHECK (Status IN ('Invited','Confirmed','Attended','Absent')),
    UNIQUE (MeetingId, UserId)
);

CREATE TABLE Polls (
    PollId        INT PRIMARY KEY IDENTITY,
    MeetingId     INT NULL REFERENCES Meetings(MeetingId),
    Question      NVARCHAR(500) NOT NULL,
    TargetScope   NVARCHAR(20) NOT NULL DEFAULT 'Society',
    OpenAt        DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
    CloseAt       DATETIME2 NOT NULL,
    Status        NVARCHAR(20) NOT NULL DEFAULT 'Active'
        CHECK (Status IN ('Draft','Active','Closed','Cancelled')),
    RequiredQuorum INT NULL,  -- minimum votes needed (e.g. 250)
    CreatedBy     INT NOT NULL REFERENCES Users(UserId),
    CreatedAt     DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);

CREATE TABLE PollOptions (
    OptionId      INT PRIMARY KEY IDENTITY,
    PollId        INT NOT NULL REFERENCES Polls(PollId),
    OptionText    NVARCHAR(200) NOT NULL,
    DisplayOrder  INT NOT NULL DEFAULT 0
);

CREATE TABLE PollVotes (
    VoteId        INT PRIMARY KEY IDENTITY,
    PollId        INT NOT NULL REFERENCES Polls(PollId),
    OptionId      INT NOT NULL REFERENCES PollOptions(OptionId),
    FlatId        INT NOT NULL REFERENCES Flats(FlatId),   -- one vote per flat
    VotedByUserId INT NOT NULL REFERENCES Users(UserId),
    VotedAt       DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
    UNIQUE (PollId, FlatId)
);

-- ─────────────────────────────────────────
--  SECTION 12 – DOCUMENTS
-- ─────────────────────────────────────────

CREATE TABLE Documents (
    DocumentId    INT PRIMARY KEY IDENTITY,
    CategoryId    INT NOT NULL REFERENCES DocumentCategories(CategoryId),
    Title         NVARCHAR(200) NOT NULL,
    FileName      NVARCHAR(200) NOT NULL,
    FilePath      NVARCHAR(500) NOT NULL,
    FileSizeBytes BIGINT NULL,
    MimeType      NVARCHAR(100) NULL,
    TargetScope   NVARCHAR(20) NOT NULL DEFAULT 'Society',
    PhaseId       INT NULL REFERENCES Phases(PhaseId),
    BuildingId    INT NULL REFERENCES Buildings(BuildingId),
    UploadedBy    INT NOT NULL REFERENCES Users(UserId),
    UploadedAt    DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
    IsActive      BIT NOT NULL DEFAULT 1
);

-- ─────────────────────────────────────────
--  SECTION 13 – GATE / SECURITY INCIDENTS
-- ─────────────────────────────────────────

CREATE TABLE SecurityIncidents (
    IncidentId     INT PRIMARY KEY IDENTITY,
    IncidentNumber NVARCHAR(20) NOT NULL UNIQUE,  -- #INC-0012
    ReportedByStaffId INT NOT NULL REFERENCES Staff(StaffId),
    BuildingId     INT NULL REFERENCES Buildings(BuildingId),
    IncidentType   NVARCHAR(50) NOT NULL,         -- UnauthorizedEntry, Theft, Fire, MedicalEmergency, Other
    Description    NVARCHAR(1000) NOT NULL,
    Severity       NVARCHAR(20) NOT NULL DEFAULT 'Low'
        CHECK (Severity IN ('Low','Medium','High','Critical')),
    OccurredAt     DATETIME2 NOT NULL,
    ResolvedAt     DATETIME2 NULL,
    ActionTaken    NVARCHAR(1000) NULL,
    Status         NVARCHAR(20) NOT NULL DEFAULT 'Open'
        CHECK (Status IN ('Open','Investigating','Resolved','Closed')),
    CreatedAt      DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);

-- ─────────────────────────────────────────
--  SECTION 14 – AUDIT LOG
-- ─────────────────────────────────────────

CREATE TABLE AuditLogs (
    AuditId       BIGINT PRIMARY KEY IDENTITY,
    UserId        INT NULL REFERENCES Users(UserId),
    Action        NVARCHAR(100) NOT NULL,    -- Create, Update, Delete, Login, Logout, Export
    EntityType    NVARCHAR(50) NULL,         -- Flat, Payment, Complaint, ...
    EntityId      INT NULL,
    OldValues     NVARCHAR(MAX) NULL,        -- JSON snapshot before
    NewValues     NVARCHAR(MAX) NULL,        -- JSON snapshot after
    IPAddress     NVARCHAR(50) NULL,
    UserAgent     NVARCHAR(300) NULL,
    CreatedAt     DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);

-- ─────────────────────────────────────────
--  SECTION 15 – REFRESH TOKENS (AUTH)
-- ─────────────────────────────────────────

CREATE TABLE RefreshTokens (
    TokenId    INT PRIMARY KEY IDENTITY,
    UserId     INT NOT NULL REFERENCES Users(UserId),
    Token      NVARCHAR(500) NOT NULL UNIQUE,
    ExpiresAt  DATETIME2 NOT NULL,
    IsRevoked  BIT NOT NULL DEFAULT 0,
    CreatedAt  DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);

-- ─────────────────────────────────────────
--  SECTION 16 – INDEXES
-- ─────────────────────────────────────────

CREATE INDEX IX_Flats_BuildingId      ON Flats(BuildingId);
CREATE INDEX IX_Flats_OccupancyStatus ON Flats(OccupancyStatus);
CREATE INDEX IX_Residents_FlatId      ON Residents(FlatId);
CREATE INDEX IX_Residents_UserId      ON Residents(UserId);
CREATE INDEX IX_Bills_FlatId_Month    ON MaintenanceBills(FlatId, BillMonth);
CREATE INDEX IX_Bills_Status          ON MaintenanceBills(BillStatus);
CREATE INDEX IX_Payments_FlatId       ON Payments(FlatId);
CREATE INDEX IX_Complaints_Status     ON Complaints(Status);
CREATE INDEX IX_Complaints_Priority   ON Complaints(Priority);
CREATE INDEX IX_VisitorLogs_Entry     ON VisitorLogs(EntryTime);
CREATE INDEX IX_VisitorLogs_Flat      ON VisitorLogs(HostFlatId);
CREATE INDEX IX_AuditLogs_UserId      ON AuditLogs(UserId);
CREATE INDEX IX_AuditLogs_EntityType  ON AuditLogs(EntityType, EntityId);
CREATE INDEX IX_Notices_Scope         ON Notices(TargetScope);
CREATE INDEX IX_PollVotes_PollFlat    ON PollVotes(PollId, FlatId);

-- ─────────────────────────────────────────
--  SECTION 17 – SEED DATA
-- ─────────────────────────────────────────

-- Roles
INSERT INTO Roles (RoleName, Description) VALUES
('SuperAdmin',      'Full system access'),
('CommitteeAdmin',  'Society/Phase level management'),
('BuildingAdmin',   'Building-level operations'),
('Owner',           'Flat owner – society services access'),
('Tenant',          'Tenant – limited access'),
('SecurityGuard',   'Gate and visitor management'),
('MaintenanceStaff','Complaints and work orders'),
('Accountant',      'Financial module only');

-- Flat Types
INSERT INTO FlatTypes (TypeName, AreaSqFt) VALUES
('2BHK', 1100.00),
('3BHK', 1450.00);

-- Phases
INSERT INTO Phases (PhaseName, PhaseCode) VALUES
('Phase 1', 'PH1'),
('Phase 2', 'PH2'),
('Phase 3', 'PH3');

-- Buildings
INSERT INTO Buildings (PhaseId, BuildingCode, BuildingName, TotalFloors) VALUES
(1, 'A1', 'Building A1', 20),
(1, 'A2', 'Building A2', 20),
(2, 'A3', 'Building A3', 20),
(3, 'A4', 'Building A4', 20),
(3, 'A5', 'Building A5', 20);

-- Complaint Categories
INSERT INTO ComplaintCategories (CategoryName, DefaultSLAHours) VALUES
('Plumbing', 12),('Electrical', 8),('Civil', 48),
('Lift', 4),('Housekeeping', 6),('Security', 2),
('Internet', 24),('Other', 24);

-- Amenity Types
INSERT INTO AmenityTypes (Name, OpenTime, CloseTime, BookingFeePerSlot, SlotDurationMinutes, RequiresBooking) VALUES
('Swimming Pool', '06:00', '21:00', 0,   60, 1),
('Gym',           '05:00', '22:00', 0,   60, 0),
('Clubhouse',     '10:00', '22:00', 500, 60, 1),
('Badminton Court','06:00','22:00',  0,  60, 1),
('Banquet Hall',  '08:00', '22:00', 2000,120,1),
('Guest Room',    '00:00', '23:59', 500, 1440,1);

-- Document Categories
INSERT INTO DocumentCategories (CategoryName) VALUES
('Society Bylaws & Rules'),('Financial Reports & Audits'),
('Meeting Minutes (MOM)'),('NOC & Certificates'),
('Government & Tax Records'),('Vendor Contracts'),('Miscellaneous');

GO
PRINT 'SocietyProDB schema created successfully.';
