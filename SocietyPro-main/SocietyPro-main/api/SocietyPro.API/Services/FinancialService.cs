using Microsoft.EntityFrameworkCore;
using SocietyPro.API.Data;
using SocietyPro.API.DTOs;
using SocietyPro.API.Models;

namespace SocietyPro.API.Services;

public interface IFinancialService
{
    Task<PagedResult<BillDto>> GetBillsAsync(int? flatId, int? buildingId, string? status, string? month, int page, int pageSize);
    Task<List<BillDto>> GenerateBillsAsync(GenerateBillsRequest request);
    Task<PaymentDto> RecordPaymentAsync(RecordPaymentRequest request, int receivedByUserId);
    Task<List<PaymentDto>> GetPaymentsAsync(int? flatId, string? month);
    Task<FinancialSummaryDto> GetSummaryAsync(int? buildingId, string? month);
    Task<List<ExpenseDto>> GetExpensesAsync();
    Task<ExpenseDto> AddExpenseAsync(CreateExpenseRequest request, int userId);
}

public class FinancialService(AppDbContext db) : IFinancialService
{
    public async Task<PagedResult<BillDto>> GetBillsAsync(int? flatId, int? buildingId, string? status, string? month, int page, int pageSize)
    {
        var q = db.MaintenanceBills.Include(b => b.Flat).ThenInclude(f => f.Building).AsQueryable();
        if (flatId.HasValue)           q = q.Where(b => b.FlatId == flatId);
        if (buildingId.HasValue)       q = q.Where(b => b.Flat.BuildingId == buildingId);
        if (!string.IsNullOrEmpty(status)) q = q.Where(b => b.BillStatus == status);
        if (!string.IsNullOrEmpty(month))  q = q.Where(b => b.BillMonth == month);

        var total = await q.CountAsync();
        var items = await q.OrderByDescending(b => b.BillMonth)
            .Skip((page - 1) * pageSize).Take(pageSize)
            .Select(b => new BillDto(b.BillId, b.Flat.FlatCode, b.BillMonth, b.Amount, b.PenaltyAmount,
                b.Amount + b.PenaltyAmount, b.DueDate, b.BillStatus))
            .ToListAsync();
        return new PagedResult<BillDto>(items, total, page, pageSize);
    }

    public async Task<List<BillDto>> GenerateBillsAsync(GenerateBillsRequest request)
    {
        var q = db.Flats
            .Include(f => f.Building)
            .Include(f => f.FlatType).ThenInclude(ft => ft.MaintenanceRateConfigs)
            .Where(f => f.IsActive).AsQueryable();
        if (request.BuildingId.HasValue) q = q.Where(f => f.BuildingId == request.BuildingId);
        if (request.PhaseId.HasValue)    q = q.Where(f => f.Building.PhaseId == request.PhaseId);

        var flats = await q.ToListAsync();
        var bills = new List<MaintenanceBill>();

        foreach (var flat in flats)
        {
            if (await db.MaintenanceBills.AnyAsync(b => b.FlatId == flat.FlatId && b.BillMonth == request.BillMonth))
                continue;

            var rate = flat.FlatType?.MaintenanceRateConfigs?.FirstOrDefault(r => r.IsActive);
            var amount = request.OverrideAmount ?? rate?.MonthlyAmount ?? 0;
            var due = DateTime.Parse(request.BillMonth + "-01").AddDays(-1).AddMonths(1);
            var bill = new MaintenanceBill
            {
                FlatId = flat.FlatId, BillMonth = request.BillMonth,
                Amount = amount, DueDate = due, BillStatus = "Pending"
            };
            bills.Add(bill);
            db.MaintenanceBills.Add(bill);
        }
        await db.SaveChangesAsync();

        return bills.Select(b => new BillDto(b.BillId, flats.First(f => f.FlatId == b.FlatId).FlatCode,
            b.BillMonth, b.Amount, b.PenaltyAmount, b.Amount + b.PenaltyAmount, b.DueDate, b.BillStatus)).ToList();
    }

    public async Task<PaymentDto> RecordPaymentAsync(RecordPaymentRequest request, int receivedByUserId)
    {
        var bill = await db.MaintenanceBills.Include(b => b.Flat).ThenInclude(f => f.Building)
            .FirstOrDefaultAsync(b => b.BillId == request.BillId)
            ?? throw new KeyNotFoundException("Bill not found.");

        var receipt = $"RCP-{DateTime.UtcNow:yyyyMMdd}-{Random.Shared.Next(1000, 9999)}";
        var payment = new Payment
        {
            BillId = bill.BillId, FlatId = bill.FlatId,
            AmountPaid = request.AmountPaid, PaymentMode = request.PaymentMode,
            TransactionRef = request.TransactionRef, ReceivedBy = receivedByUserId,
            ReceiptNumber = receipt, Notes = request.Notes
        };
        db.Payments.Add(payment);

        bill.BillStatus = "Paid";
        await db.SaveChangesAsync();

        return new PaymentDto(payment.PaymentId, bill.Flat.FlatCode, bill.BillMonth,
            payment.AmountPaid, payment.PaymentMode, payment.TransactionRef, payment.PaidAt, payment.ReceiptNumber);
    }

    public async Task<List<PaymentDto>> GetPaymentsAsync(int? flatId, string? month) =>
        await db.Payments.Include(p => p.Bill).Include(p => p.Flat).ThenInclude(f => f.Building)
            .Where(p => (!flatId.HasValue || p.FlatId == flatId) &&
                        (string.IsNullOrEmpty(month) || p.Bill.BillMonth == month))
            .OrderByDescending(p => p.PaidAt)
            .Select(p => new PaymentDto(p.PaymentId, p.Flat.FlatCode, p.Bill.BillMonth,
                p.AmountPaid, p.PaymentMode, p.TransactionRef, p.PaidAt, p.ReceiptNumber))
            .ToListAsync();

    public async Task<FinancialSummaryDto> GetSummaryAsync(int? buildingId, string? month)
    {
        var bq = db.MaintenanceBills.Include(b => b.Flat).AsQueryable();
        if (buildingId.HasValue)       bq = bq.Where(b => b.Flat.BuildingId == buildingId);
        if (!string.IsNullOrEmpty(month)) bq = bq.Where(b => b.BillMonth == month);

        var billed   = await bq.SumAsync(b => b.Amount + b.PenaltyAmount);
        var paid     = await bq.Where(b => b.BillStatus == "Paid").SumAsync(b => b.Amount + b.PenaltyAmount);
        var pending  = await bq.Where(b => b.BillStatus == "Pending").SumAsync(b => b.Amount + b.PenaltyAmount);
        var overdue  = await bq.Where(b => b.BillStatus == "Overdue").SumAsync(b => b.Amount + b.PenaltyAmount);
        var overdueCount = await bq.CountAsync(b => b.BillStatus == "Overdue");

        return new FinancialSummaryDto(billed, paid, pending, overdue, overdueCount);
    }

    public async Task<List<ExpenseDto>> GetExpensesAsync() =>
        await db.Expenses.OrderByDescending(e => e.ExpenseDate)
            .Select(e => new ExpenseDto(e.ExpenseId, e.Category, e.Description, e.Amount, e.ExpenseDate, e.VendorName))
            .ToListAsync();

    public async Task<ExpenseDto> AddExpenseAsync(CreateExpenseRequest req, int userId)
    {
        var expense = new Expense
        {
            Category = req.Category, Description = req.Description,
            Amount = req.Amount, ExpenseDate = req.ExpenseDate,
            VendorName = req.VendorName, InvoiceRef = req.InvoiceRef, CreatedBy = userId
        };
        db.Expenses.Add(expense);
        await db.SaveChangesAsync();
        return new ExpenseDto(expense.ExpenseId, expense.Category, expense.Description, expense.Amount, expense.ExpenseDate, expense.VendorName);
    }
}
