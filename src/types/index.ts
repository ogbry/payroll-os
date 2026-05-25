// User roles in the system
export type UserRole = 'super_admin' | 'admin' | 'supervisor' | 'employee_regular' | 'employee_contractual';

// Employment types
export type EmploymentType = 'regular' | 'contractual';

// User interface
export interface User {
  id: string;
  employeeId: string;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  employmentType: EmploymentType;
  department: string;
  position: string;
  avatar?: string;
  dateHired: string;
  status: 'active' | 'inactive' | 'on_leave';
  basicSalary: number;
  dailyRate: number;
  hourlyRate: number;
}

// Attendance record
export interface AttendanceRecord {
  id: string;
  userId: string;
  date: string;
  timeIn: string | null;
  timeOut: string | null;
  inputMethod: 'biometric' | 'manual';
  status: 'present' | 'late' | 'absent' | 'half_day' | 'on_leave';
  approvalStatus: 'approved' | 'pending' | 'rejected';
  overtimeHours: number;
  remarks?: string;
}

// Request types
export type RequestType = 'overtime' | 'cash_advance' | 'salary_loan' | 'bale' | 'leave_vacation' | 'leave_sick';
export type RequestStatus = 'pending' | 'approved' | 'rejected';

export interface RequestUser {
  id: string;
  employeeId: string;
  firstName: string;
  lastName: string;
  department?: string;
}

export interface Request {
  id: string;
  userId: string;
  type: RequestType;
  status: RequestStatus;
  data: Record<string, any>;
  createdAt: string;
  updatedAt: string;
  user: RequestUser;
  reviewedBy?: { firstName: string; lastName: string };
  reviewedAt?: string;
  remarks?: string;
}

// Dashboard stats
export interface DashboardStats {
  totalEmployees: number;
  presentToday: number;
  lateToday: number;
  absentToday: number;
  pendingRequests: number;
  totalPayroll: number;
  attendanceRate: number;
}

// Payroll
export interface PayrollPeriod {
  id: string;
  companyId: string;
  startDate: string;
  endDate: string;
  status: 'draft' | 'processing' | 'finalized' | 'paid';
  label?: string;
  createdAt: string;
  records?: PayrollRecord[];
}

export interface PayrollRecord {
  id: string;
  userId: string;
  periodId: string;
  daysWorked: number;
  basePay: number;
  overtimePay: number;
  nightDifferential: number;
  allowances: number;
  grossPay: number;
  sssDeduction: number;
  philhealthDeduction: number;
  pagibigDeduction: number;
  taxDeduction: number;
  loanDeductions: number;
  cashAdvanceDeductions: number;
  totalDeductions: number;
  netPay: number;
  user?: {
    id: string;
    employeeId: string;
    firstName: string;
    lastName: string;
    department?: string;
    position?: string;
    dailyRate: number;
    basicSalary: number;
  };
}

// Role display names
export const ROLE_DISPLAY_NAMES: Record<UserRole, string> = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  supervisor: 'Supervisor',
  employee_regular: 'Employee',
  employee_contractual: 'Contractual',
};

// Role badge colors
export const ROLE_COLORS: Record<UserRole, string> = {
  super_admin: 'bg-purple-500/20 text-purple-600',
  admin: 'bg-brand-red/20 text-brand-red',
  supervisor: 'bg-brand-blue/20 text-brand-blue',
  employee_regular: 'bg-blue-500/20 text-blue-600',
  employee_contractual: 'bg-gray-500/20 text-gray-600',
};
