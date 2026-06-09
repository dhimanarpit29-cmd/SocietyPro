# SocietyPro – Project README

## Architecture Overview

```
society-management/
├── api/SocietyPro.API/          .NET 10 Web API
│   ├── Models/                  EF Core entity classes
│   │   ├── Property.cs          Phase, Building, Floor, FlatType, Flat
│   │   ├── User.cs              Role, User, RefreshToken, Resident, Vehicle
│   │   ├── Financial.cs         MaintenanceBill, Payment, Expense, FundLedger
│   │   ├── Operations.cs        Complaint, Visitor, Notice, SecurityIncident
│   │   └── Facility.cs          Amenity, Parking, Staff, Vendor, Meeting, Poll, Document, AuditLog
│   ├── Data/AppDbContext.cs      EF Core DbContext with seed data
│   ├── DTOs/AllDtos.cs          Request/Response records
│   ├── Services/                Business logic (Auth, Property, Resident, Financial, etc.)
│   ├── Controllers/             REST API endpoints (all 13 modules)
│   ├── Middleware/              Global error handling
│   ├── Program.cs               DI, JWT, Swagger, CORS, EF
│   └── appsettings.json         Connection string, JWT settings, file storage path
│
├── web/                         React + Vite + TypeScript Web App
│   └── src/
│       ├── types/index.ts       TypeScript interfaces (mirrors API DTOs)
│       ├── api/client.ts        Axios instance with JWT + refresh interceptors
│       ├── api/index.ts         Per-module API functions
│       ├── store/authStore.ts   Zustand auth store (persisted)
│       ├── components/layout/   AppLayout, Sidebar
│       ├── components/ui/       ProtectedRoute
│       └── pages/               Dashboard + 12 module pages
│
├── mobile/                      Expo React Native app (blank-typescript)
│
└── database/migrations/
    └── 001_InitialSchema.sql    Complete MSSQL schema (17 sections, seed data)
```

## Prerequisites

- SQL Server / SQL Server Express (update connection string in appsettings.json)
- .NET 10 SDK
- Node.js 18+

## Quick Start

### 1. Database
Run `database/migrations/001_InitialSchema.sql` in SSMS or sqlcmd.

### 2. API
```powershell
cd api/SocietyPro.API
# Edit appsettings.json → update ConnectionStrings.DefaultConnection
dotnet run
# Swagger: http://localhost:5000/swagger
```

### 3. Web App
```powershell
cd web
# Edit .env → VITE_API_URL=http://localhost:5000
npm run dev
# Opens at http://localhost:5173
```

### 4. Mobile App
```powershell
cd mobile
npx expo start
```

## Default Login
- Phone: (any registered phone)
- Password: last 4 digits of phone number (set on resident creation)

## API Modules
| Module | Base URL |
|--------|---------|
| Auth | /api/auth |
| Property | /api/property |
| Residents | /api/residents |
| Financial | /api/financial |
| Complaints | /api/complaints |
| Visitors | /api/visitors |
| Notices | /api/notices |
| Amenities | /api/amenities |
| Staff & Vendors | /api/staff |
| Meetings & Polls | /api/meetings |
| Documents | /api/documents |
| Dashboard | /api/dashboard |

## User Roles
`SuperAdmin`, `CommitteeAdmin`, `BuildingAdmin`, `Owner`, `Tenant`, `SecurityGuard`, `MaintenanceStaff`, `Accountant`

## File Storage
Documents are stored on disk at `C:\SocietyProFiles` (configurable via `appsettings.json > FileStorage.BasePath`).
