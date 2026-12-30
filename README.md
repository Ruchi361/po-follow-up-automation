# PO Follow-up Automation

Google Apps Script that checks purchase orders every morning and emails each warehouse a list of the ones still pending.

Before this, someone has to open every PO, check if it was invoiced and send a reminder. The script does the same check for all POs.

## What it does

1. Reads the `POs` and `Invoices` sheets
2. Adds up invoices for each PO, because one PO can be invoiced in parts
3. Sets the status: Invoiced, Pending, Expiring soon, Expired, Closed short or Cancelled
4. Sends one email to each warehouse, with POs that expire first on top
5. Writes to the `Log` sheet, so the same list is not sent twice in a day

## Problem with PO numbers

The same PO is written differently in different systems: `PO8102`, `'po8102` and `PO 8102`. A simple lookup misses these and shows the PO as pending. `cleanPo()` removes spaces and symbols before matching.

## Setup

1. Make a Google Sheet with four tabs: `POs`, `Invoices`, `Warehouses`, `Log`. Copy the columns from `sample_data`
2. Open Extensions > Apps Script and paste `apps_script/Code.gs`
3. Run `createTrigger` once. It will then run every day at about 9 AM

## Test without Google Sheets

```
node test_locally.js
```

This runs the same code on the sample data for 16 September 2025. It does not send any email.

```
PO8101 North  Expiring soon
PO8102 North  Invoiced
PO8103 South  Expiring soon
PO8104 South  Expired
PO8105 North  Closed short
PO8106 West   Invoiced
PO8107 North  Cancelled
PO8108 South  Pending
PO8109 North  Expiring soon
PO8110 West   Pending

Emails: 3
  north@example.com | [URGENT 2] North: 2 pending POs
  south@example.com | [URGENT 1] South: 2 pending POs
  west@example.com | West: 1 pending PO
```

All POs and email addresses in the sample are made up.

Columns, rules and assumptions are in [DOCUMENTATION.md](DOCUMENTATION.md).
