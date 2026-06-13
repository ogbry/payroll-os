'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useSession } from 'next-auth/react';
import { ROLE_DISPLAY_NAMES, ROLE_COLORS, UserRole } from '@/types';
import { useToast } from '@/lib/toast';

interface Employee {
  id: string;
  employeeId: string;
  firstName: string;
  lastName: string;
  email: string;
  department?: string;
  position?: string;
  role: UserRole;
  employmentType: string;
  status: string;
  dateHired?: string;
  basicSalary?: number;
  dailyRate?: number;
  hourlyRate?: number;
}

const defaultAddForm = {
  firstName: '', lastName: '', email: '', password: '', department: '', position: '',
  role: 'employee_regular', employmentType: 'regular', dateHired: '',
  basicSalary: '', dailyRate: '', hourlyRate: '',
};

type EditForm = Omit<typeof defaultAddForm, 'password'> & { status: string };

const PAGE_SIZE = 12;

export default function EmployeesPage() {
  const { data: session } = useSession();
  const { toast } = useToast();
  const role = session?.user?.role ?? '';
  const canManage = ['super_admin', 'admin'].includes(role);

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [allDepartments, setAllDepartments] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterDepartment, setFilterDepartment] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  // Add modal
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [addForm, setAddForm] = useState(defaultAddForm);
  const [addError, setAddError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Edit modal
  const [editEmployee, setEditEmployee] = useState<Employee | null>(null);
  const [editForm, setEditForm] = useState<EditForm>({ ...defaultAddForm, status: 'active' });

  // Delete confirmation
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const departmentsFetched = useRef(false);

  const fetchDepartments = useCallback(() => {
    fetch('/api/employees?limit=500')
      .then((r) => r.json())
      .then((data) => {
        const depts = [...new Set(
          (data.employees ?? []).map((e: Employee) => e.department).filter(Boolean)
        )] as string[];
        setAllDepartments(depts);
      })
      .catch(() => {});
  }, []);

  const fetchEmployees = useCallback(async () => {
    setIsLoading(true);
    const params = new URLSearchParams();
    if (searchQuery) params.set('search', searchQuery);
    if (filterDepartment) params.set('department', filterDepartment);
    if (filterStatus) params.set('status', filterStatus);
    params.set('page', String(page));
    params.set('limit', String(PAGE_SIZE));

    const res = await fetch(`/api/employees?${params}`);
    const data = await res.json();
    setEmployees(data.employees ?? []);
    setTotal(data.total ?? 0);
    setIsLoading(false);
  }, [searchQuery, filterDepartment, filterStatus, page]);

  useEffect(() => {
    if (!departmentsFetched.current) {
      departmentsFetched.current = true;
      fetchDepartments();
    }
  }, [fetchDepartments]);

  useEffect(() => {
    const timer = setTimeout(fetchEmployees, 300);
    return () => clearTimeout(timer);
  }, [fetchEmployees]);

  // Reset to page 1 on filter/search change
  useEffect(() => { setPage(1); }, [searchQuery, filterDepartment, filterStatus]);

  const totalPages = Math.ceil(total / PAGE_SIZE);
  const regularCount = employees.filter((e) => e.employmentType === 'regular').length;
  const contractualCount = employees.filter((e) => e.employmentType === 'contractual').length;
  const onLeaveCount = employees.filter((e) => e.status === 'on_leave').length;

  // --- Add employee ---
  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError('');
    setIsSaving(true);

    const res = await fetch('/api/employees', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...addForm,
        password: addForm.password || undefined, // omit to use server default "changeme123"
        basicSalary: Number(addForm.basicSalary) || 0,
        dailyRate: Number(addForm.dailyRate) || 0,
        hourlyRate: Number(addForm.hourlyRate) || 0,
      }),
    });

    const data = await res.json();
    setIsSaving(false);

    if (!res.ok) { setAddError(data.error ?? 'Failed to add employee.'); return; }

    toast('Employee added successfully.', 'success');
    setIsAddOpen(false);
    setAddForm(defaultAddForm);
    fetchEmployees();
    fetchDepartments();
  };

  // --- Edit employee ---
  const openEdit = (emp: Employee) => {
    setEditEmployee(emp);
    setEditForm({
      firstName: emp.firstName,
      lastName: emp.lastName,
      email: emp.email,
      department: emp.department ?? '',
      position: emp.position ?? '',
      role: emp.role,
      employmentType: emp.employmentType,
      dateHired: emp.dateHired ? emp.dateHired.split('T')[0] : '',
      basicSalary: String(emp.basicSalary ?? ''),
      dailyRate: String(emp.dailyRate ?? ''),
      hourlyRate: String(emp.hourlyRate ?? ''),
      status: emp.status,
    });
  };

  const handleEditEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editEmployee) return;
    setIsSaving(true);

    const res = await fetch(`/api/employees/${editEmployee.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...editForm,
        basicSalary: Number(editForm.basicSalary) || undefined,
        dailyRate: Number(editForm.dailyRate) || undefined,
        hourlyRate: Number(editForm.hourlyRate) || undefined,
      }),
    });

    const data = await res.json();
    setIsSaving(false);

    if (!res.ok) { toast(data.error ?? 'Failed to update employee.', 'error'); return; }

    toast('Employee updated successfully.', 'success');
    setEditEmployee(null);
    fetchEmployees();
    fetchDepartments();
  };

  // --- Deactivate (soft-delete) employee ---
  const handleDeactivate = async () => {
    if (!deleteId) return;
    const res = await fetch(`/api/employees/${deleteId}`, { method: 'DELETE' });
    const data = await res.json();
    if (res.ok) {
      toast('Employee deactivated.', 'success');
      fetchEmployees();
    } else {
      toast(data.error ?? 'Failed to deactivate employee.', 'error');
    }
    setDeleteId(null);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Employees</h2>
          <p className="text-foreground-muted">Manage employee records and information</p>
        </div>
        {canManage && (
          <button onClick={() => setIsAddOpen(true)} className="btn-primary flex items-center gap-2 w-fit">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
            </svg>
            Add Employee
          </button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card"><p className="text-sm text-foreground-muted">Total</p><p className="text-3xl font-bold text-foreground">{total}</p></div>
        <div className="card"><p className="text-sm text-foreground-muted">Regular</p><p className="text-3xl font-bold text-brand-red">{regularCount}</p></div>
        <div className="card"><p className="text-sm text-foreground-muted">Contractual</p><p className="text-3xl font-bold text-brand-blue">{contractualCount}</p></div>
        <div className="card"><p className="text-sm text-foreground-muted">On Leave</p><p className="text-3xl font-bold text-blue-400">{onLeaveCount}</p></div>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-foreground-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input type="text" placeholder="Search by name or ID..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="input pl-10" />
          </div>
          <select value={filterDepartment} onChange={(e) => setFilterDepartment(e.target.value)} className="input w-auto">
            <option value="">All Departments</option>
            {allDepartments.map((dept) => <option key={dept} value={dept}>{dept}</option>)}
          </select>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="input w-auto">
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="on_leave">On Leave</option>
          </select>
        </div>
      </div>

      {/* Employee Grid */}
      {isLoading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <div key={i} className="card h-52 animate-pulse bg-background-secondary" />)}
        </div>
      ) : employees.length === 0 ? (
        <div className="card text-center py-16">
          <svg className="w-16 h-16 mx-auto mb-4 text-foreground-muted opacity-40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
          </svg>
          <p className="text-foreground-muted">No employees found.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {employees.map((employee) => (
            <div key={employee.id} className="card hover:border-brand-red/50 group">
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-brand-red to-brand-blue flex items-center justify-center flex-shrink-0">
                  <span className="text-white text-lg font-bold">
                    {employee.firstName[0]}{employee.lastName[0]}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-foreground truncate">{employee.firstName} {employee.lastName}</h3>
                    <span className={`badge text-xs ${employee.status === 'active' ? 'badge-success' : employee.status === 'on_leave' ? 'badge-info' : 'badge-error'}`}>
                      {employee.status === 'on_leave' ? 'Leave' : employee.status}
                    </span>
                  </div>
                  <p className="text-sm text-foreground-muted">{employee.position}</p>
                  <p className="text-xs text-foreground-muted font-mono">{employee.employeeId}</p>
                </div>
                {canManage && (
                  <div className="flex gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                    <button onClick={() => openEdit(employee)} title="Edit" className="p-1.5 rounded-lg hover:bg-background-tertiary text-foreground-muted hover:text-foreground transition-colors">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                    </button>
                    {employee.status !== 'inactive' && (
                      <button onClick={() => setDeleteId(employee.id)} title="Deactivate" className="p-1.5 rounded-lg hover:bg-red-500/10 text-foreground-muted hover:text-red-400 transition-colors">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" /></svg>
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-4 pt-4 border-t border-border space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-foreground-muted">Department</span>
                  <span className="text-foreground">{employee.department ?? '—'}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-foreground-muted">Role</span>
                  <span className={`badge text-xs ${ROLE_COLORS[employee.role] ?? ''}`}>
                    {ROLE_DISPLAY_NAMES[employee.role] ?? employee.role}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-foreground-muted">Type</span>
                  <span className={`badge text-xs ${employee.employmentType === 'regular' ? 'badge-success' : 'badge-warning'}`}>
                    {employee.employmentType.charAt(0).toUpperCase() + employee.employmentType.slice(1)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {total > PAGE_SIZE && (
        <Pagination page={page} total={total} pageSize={PAGE_SIZE} onChange={setPage} />
      )}

      {/* Add Employee Modal */}
      {isAddOpen && createPortal(
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="modal-card w-full max-w-lg max-h-[90vh] overflow-y-auto animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-foreground">Add New Employee</h3>
              <button onClick={() => setIsAddOpen(false)} className="p-2 rounded-lg hover:bg-background-tertiary transition-colors">
                <svg className="w-5 h-5 text-foreground-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <form onSubmit={handleAddEmployee} className="space-y-4">
              {addError && <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 text-sm">{addError}</div>}
              <EmployeeFormFields form={addForm} onChange={(f) => setAddForm(f as typeof defaultAddForm)} showStatus={false} showPassword />
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setIsAddOpen(false)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={isSaving} className={`btn-primary flex-1 ${isSaving ? 'opacity-60 cursor-not-allowed' : ''}`}>
                  {isSaving ? 'Adding...' : 'Add Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Edit Employee Modal */}
      {editEmployee && createPortal(
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="modal-card w-full max-w-lg max-h-[90vh] overflow-y-auto animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-foreground">Edit Employee</h3>
              <button onClick={() => setEditEmployee(null)} className="p-2 rounded-lg hover:bg-background-tertiary transition-colors">
                <svg className="w-5 h-5 text-foreground-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <form onSubmit={handleEditEmployee} className="space-y-4">
              <EmployeeFormFields form={editForm} onChange={(f) => setEditForm(f as EditForm)} showStatus={true} />
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setEditEmployee(null)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={isSaving} className={`btn-primary flex-1 ${isSaving ? 'opacity-60 cursor-not-allowed' : ''}`}>
                  {isSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Deactivate Confirmation */}
      {deleteId && createPortal(
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="modal-card w-full max-w-sm animate-fade-in">
            <h3 className="text-lg font-semibold text-foreground mb-2">Deactivate Employee?</h3>
            <p className="text-sm text-foreground-muted mb-6">This will set the employee status to inactive. You can re-activate them by editing the employee later.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteId(null)} className="btn-secondary flex-1">Cancel</button>
              <button onClick={handleDeactivate} className="flex-1 px-4 py-2 rounded-xl bg-red-500 text-white font-medium hover:bg-red-600 transition-colors">Deactivate</button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

interface FormFields {
  firstName: string; lastName: string; email: string; password?: string; department: string;
  position: string; role: string; employmentType: string; dateHired: string;
  basicSalary: string; dailyRate: string; hourlyRate: string; status?: string;
}

function EmployeeFormFields({ form, onChange, showStatus, showPassword }: { form: FormFields; onChange: (f: FormFields) => void; showStatus: boolean; showPassword?: boolean }) {
  const [showPw, setShowPw] = useState(false);

  const set = (key: keyof FormFields) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    onChange({ ...form, [key]: e.target.value });

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-foreground-muted mb-2">First Name</label>
          <input type="text" className="input" placeholder="Juan" value={form.firstName} onChange={set('firstName')} required />
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground-muted mb-2">Last Name</label>
          <input type="text" className="input" placeholder="Dela Cruz" value={form.lastName} onChange={set('lastName')} required />
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-foreground-muted mb-2">Email</label>
        <input type="email" className="input" placeholder="juan@company.com" value={form.email} onChange={set('email')} required />
      </div>
      {showPassword && (
        <div>
          <label className="block text-sm font-medium text-foreground-muted mb-2">Password</label>
          <div className="relative">
            <input
              type={showPw ? 'text' : 'password'}
              className="input pr-10"
              placeholder="Leave blank to use system default"
              value={form.password ?? ''}
              onChange={set('password')}
            />
            <button
              type="button"
              onClick={() => setShowPw(!showPw)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-foreground-muted hover:text-foreground transition-colors"
            >
              {showPw ? (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
              ) : (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
              )}
            </button>
          </div>
          <p className="text-xs text-foreground-muted mt-1">Leave blank to use the system default password.</p>
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-foreground-muted mb-2">Department</label>
          <input type="text" className="input" placeholder="Sales" value={form.department} onChange={set('department')} />
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground-muted mb-2">Position</label>
          <input type="text" className="input" placeholder="Pharmacy Assistant" value={form.position} onChange={set('position')} />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-foreground-muted mb-2">Role</label>
          <select className="input" value={form.role} onChange={set('role')}>
            <option value="employee_regular">Employee</option>
            <option value="employee_contractual">Contractual</option>
            <option value="supervisor">Supervisor</option>
            <option value="admin">Admin</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground-muted mb-2">Employment Type</label>
          <select className="input" value={form.employmentType} onChange={set('employmentType')}>
            <option value="regular">Regular</option>
            <option value="contractual">Contractual</option>
          </select>
        </div>
      </div>
      {showStatus && (
        <div>
          <label className="block text-sm font-medium text-foreground-muted mb-2">Status</label>
          <select className="input" value={form.status ?? 'active'} onChange={set('status')}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="on_leave">On Leave</option>
          </select>
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-sm font-medium text-foreground-muted mb-2">Basic Salary (₱)</label>
          <input type="number" className="input" placeholder="15000" value={form.basicSalary} onChange={set('basicSalary')} />
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground-muted mb-2">Daily Rate (₱)</label>
          <input type="number" className="input" placeholder="500" value={form.dailyRate} onChange={set('dailyRate')} />
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground-muted mb-2">Hourly Rate (₱)</label>
          <input type="number" className="input" placeholder="62.5" value={form.hourlyRate} onChange={set('hourlyRate')} />
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-foreground-muted mb-2">Date Hired</label>
        <input type="date" className="input" value={form.dateHired} onChange={set('dateHired')} />
      </div>
    </>
  );
}

function Pagination({ page, total, pageSize, onChange }: { page: number; total: number; pageSize: number; onChange: (p: number) => void }) {
  const totalPages = Math.ceil(total / pageSize);
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);

  return (
    <div className="flex items-center justify-between">
      <p className="text-sm text-foreground-muted">Showing {start}–{end} of {total} employees</p>
      <div className="flex items-center gap-1">
        <button onClick={() => onChange(page - 1)} disabled={page === 1} className="px-3 py-1.5 rounded-lg text-sm bg-background-secondary text-foreground-muted hover:bg-background-tertiary disabled:opacity-40 disabled:cursor-not-allowed transition-colors">Prev</button>
        {Array.from({ length: totalPages }, (_, i) => i + 1)
          .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
          .reduce<(number | '...')[]>((acc, p, idx, arr) => {
            if (idx > 0 && p - (arr[idx - 1] as number) > 1) acc.push('...');
            acc.push(p);
            return acc;
          }, [])
          .map((p, i) =>
            p === '...' ? (
              <span key={`ellipsis-${i}`} className="px-2 py-1.5 text-sm text-foreground-muted">…</span>
            ) : (
              <button key={p} onClick={() => onChange(p as number)} className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${page === p ? 'bg-brand-red text-white' : 'bg-background-secondary text-foreground-muted hover:bg-background-tertiary'}`}>{p}</button>
            )
          )}
        <button onClick={() => onChange(page + 1)} disabled={page === totalPages} className="px-3 py-1.5 rounded-lg text-sm bg-background-secondary text-foreground-muted hover:bg-background-tertiary disabled:opacity-40 disabled:cursor-not-allowed transition-colors">Next</button>
      </div>
    </div>
  );
}
