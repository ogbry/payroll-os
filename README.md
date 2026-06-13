# PayrollOS

A multi-tenant SaaS payroll management system for Philippine companies. Handles attendance tracking, employee requests, leave management, and full payroll computation with SSS, PhilHealth, Pag-IBIG, and BIR TRAIN Law deductions.

---

## Getting Started

### Registering your company

Go to `/register` and fill in your company name and your Super Admin account details. This creates your company workspace — all data is isolated per company.

### Logging in

Go to `/login` with your email and password. First-time employees use the initial password set by their admin and should change it immediately via **My Profile → Change Password**.

---

## Roles

| Role | What they can do |
|------|-----------------|
| **Super Admin** | Full access — all features + company settings |
| **Admin** | Same as Super Admin minus a few owner-level controls |
| **Supervisor** | Approve/reject requests and attendance entries, view all employees |
| **Employee (Regular)** | Clock in/out, submit requests, view own payslip |
| **Employee (Contractual)** | Same as Regular with different benefit limits |

---

## Features

### Dashboard

Your landing page after login. Shows:
- **Admins/Supervisors** — pending requests that need approval, attendance summary, workforce stats
- **Employees** — Quick Actions (Time Clock, Request OT, Cash Advance) and recent activity

---

### Attendance

**Clocking in and out**

Use the **Clock In** button on the Attendance page or the **Time Clock** button on the Dashboard. A floating timer appears in the bottom-right corner of every page once you're clocked in, showing your total hours. You can minimize it to a pill or clock out directly from it.

**Manual Entry**

Click **Manual Entry** in the top-right toggle to submit a manual time entry (date, time in, time out, status). Manual entries from employees require supervisor approval. Admins can enter attendance for any employee on any past date.

**Admins / Supervisors**

See a full table of all employees for the selected date with approve/reject controls for manual entries.

---

### Requests

Employees can submit:

| Type | Description |
|------|-------------|
| **Overtime** | Request approval for rendered overtime hours |
| **Cash Advance** | Request a cash advance against salary (subject to company limits) |
| **Salary Loan** | Request a salary loan with installment deductions over a set term |
| **Bale** | One-time salary advance, deducted in the next payroll |
| **Vacation Leave** | File a vacation leave for specific dates |
| **Sick Leave** | File a sick leave for specific dates |

Supervisors and admins can approve or reject requests from the same page.

---

### Leave

Tracks leave balances per employee based on employment type. Leave limits are configured per company in **Settings**. Approved leave requests automatically count against the balance.

---

### Payroll *(Admin / Super Admin only)*

**Creating a payroll period**

1. Go to **Payroll** → **New Period**
2. Set the start and end dates and a label (e.g., "June 1–15 2026")
3. Click **Compute** — the system calculates each employee's gross pay, deductions (SSS, PhilHealth, Pag-IBIG, BIR), approved loans, and net pay
4. Review records, then **Finalize** the period to lock it

**Deductions computed automatically**

- SSS, PhilHealth, Pag-IBIG contributions (Philippine statutory rates)
- BIR withholding tax (TRAIN Law brackets)
- Approved salary loan installments (stops automatically when the loan term is complete)
- Cash advances and bale (deducted once, won't repeat)
- Absences and late deductions based on attendance records

**Payslips**

Once a period is finalized, employees can view and print their payslip from **My Payslip**. Admins can view all payslips from **Payslips**.

---

### Employees *(Admin / Super Admin only)*

Manage your workforce — add, edit, and deactivate employees. When adding a new employee you can set a custom password or leave it blank — a default password will be assigned that you can share with the employee so they can log in and change it.

Fields per employee: name, email, role, employment type, department, position, date hired, salary rates.

---

### Settings *(Admin / Super Admin only)*

Configure your company's payroll and HR rules:

- **Work Hours** — start time, end time, grace period for late
- **Overtime** — rates for regular and rest day OT
- **Deductions** — toggle SSS, PhilHealth, Pag-IBIG, BIR on/off
- **Attendance** — enable/disable manual entry, require approval
- **Requests** — enable/disable cash advance, salary loan, overtime requests, bale
- **Limits** — max cash advance (regular vs contractual), max salary loan
- **Leave** — vacation and sick leave days per year (regular vs contractual)

---

### My Profile

View your employee details and compensation. Update your name, department, and position. Change your password under the **Change Password** section — you'll need your current password to confirm.

---

## Deployment

See [DEPLOY.md](./DEPLOY.md) for instructions on deploying with Vercel + PostgreSQL on a VPS.
