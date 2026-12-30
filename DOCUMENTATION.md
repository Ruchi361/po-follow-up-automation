# Documentation

## Business problem

Channels send many purchase orders every day and each one has an expiry date. If nobody follows up, a PO expires and the sale is lost. Checking every PO by hand is slow and some are missed.

## Sheets

**POs**

| Column | Meaning |
|---|---|
| po_number | PO number from the channel |
| po_date, expiry_date | Dates |
| channel, warehouse | Who ordered and who delivers |
| qty | Units ordered |
| cancelled | "yes" if cancelled |
| status | Filled by the script |

**Invoices:** invoice_number, po_number, qty

**Warehouses:** warehouse, email

**Log:** date, warehouse, pending_pos. Filled by the script

## Status rules

Checked in this order:

1. Cancelled
2. Invoiced, when invoiced quantity is equal to or more than ordered
3. Expired or Closed short, when the expiry date has passed
4. Expiring soon, 3 days or less left
5. Pending

## Functions

| Function | Work |
|---|---|
| runDailyFollowUp | Main function |
| createTrigger | Starts the daily run and removes old triggers first |
| sumInvoices | Adds up part invoices |
| getStatus | Status rules |
| cleanPo | Makes PO numbers match |
| makeEmail | Creates the email table |

## If something goes wrong

- **No email:** check Executions in Apps Script, then the Log sheet. It sends only once a day to each warehouse
- **PO shows pending but is invoiced:** compare the PO number in both sheets
- **Status column empty:** the header must be exactly `status`

## Limits

- Gmail has a daily email limit
- The local test checks the logic with sample data. It does not test Gmail or triggers
