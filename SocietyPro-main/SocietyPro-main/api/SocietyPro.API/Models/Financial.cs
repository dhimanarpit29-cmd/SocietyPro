using System.ComponentModel.DataAnnotations;

namespace SocietyPro.API.Models;

public class MaintenanceBill
{
    [Key]
    public int BillId { get; set; }
    public int FlatId { get; set; }
    public Flat Flat { get; set; } = null!;
    public string BillMonth { get; set; } = string.Empty; // "2026-04"
    public decimal Amount { get; set; }
    public decimal PenaltyAmount { get; set; }
    public DateTime DueDate { get; set; }
    public string BillStatus { get; set; } = "Pending";
    public DateTime GeneratedAt { get; set; } = DateTime.UtcNow;
    public int? GeneratedBy { get; set; }
    public ICollection<Payment> Payments { get; set; } = [];
}

public class Payment
{
    public int PaymentId { get; set; }
    public int BillId { get; set; }
    public MaintenanceBill Bill { get; set; } = null!;
    public int FlatId { get; set; }
    public Flat Flat { get; set; } = null!;
    public int? ResidentId { get; set; }
    public Resident? Resident { get; set; }
    public decimal AmountPaid { get; set; }
    public string PaymentMode { get; set; } = string.Empty;
    public string? TransactionRef { get; set; }
    public DateTime PaidAt { get; set; } = DateTime.UtcNow;
    public int? ReceivedBy { get; set; }
    public string ReceiptNumber { get; set; } = string.Empty;
    public string? Notes { get; set; }
}

public class Expense
{
    public int ExpenseId { get; set; }
    public string Category { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public DateTime ExpenseDate { get; set; }
    public string? VendorName { get; set; }
    public string? InvoiceRef { get; set; }
    public int? ApprovedBy { get; set; }
    public int CreatedBy { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class FundLedger
{
    [Key]
    public int LedgerEntryId { get; set; }
    public string FundType { get; set; } = string.Empty;
    public string EntryType { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public decimal Balance { get; set; }
    public string? ReferenceType { get; set; }
    public int? ReferenceId { get; set; }
    public string Narration { get; set; } = string.Empty;
    public DateTime EntryDate { get; set; }
    public int CreatedBy { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
