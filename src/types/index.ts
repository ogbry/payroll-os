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
  overtimeHours: number;
  remarks?: string;
}

// Request types
export type RequestType = 'overtime' | 'cash_advance' | 'bale';
export type RequestStatus = 'pending' | 'approved' | 'rejected';

export interface Request {
  id: string;
  userId: string;
  userName: string;
  type: RequestType;
  status: RequestStatus;
  createdAt: string;
  updatedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  remarks?: string;
}

export interface OvertimeRequest extends Request {
  type: 'overtime';
  date: string;
  hours: number;
  reason: string;
}

export interface CashAdvanceRequest extends Request {
  type: 'cash_advance' | 'bale';
  amount: number;
  purpose: string;
  paybackPeriod: number; // in pay periods
}

// System settings
export interface SystemSettings {
  overtimeRatePercentage: number; // e.g., 125 for 1.25x
  nightDifferentialPercentage: number;
  maxCashAdvance: number;
  maxBale: number;
  workSchedule: {
    startTime: string;
    endTime: string;
    breakDuration: number; // in minutes
  };
  payPeriod: 'weekly' | 'biweekly' | 'monthly';
  graceMinutes: number; // late grace period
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

// Navigation item
export interface NavItem {
  name: string;
  href: string;
  icon: string;
  roles: UserRole[];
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
  admin: 'bg-tgp-red/20 text-tgp-red',
  supervisor: 'bg-tgp-blue/20 text-tgp-blue',
  employee_regular: 'bg-blue-500/20 text-blue-600',
  employee_contractual: 'bg-gray-500/20 text-gray-600',
};
