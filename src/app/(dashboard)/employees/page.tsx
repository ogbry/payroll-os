'use client';

import { useState } from 'react';
import { ROLE_DISPLAY_NAMES, ROLE_COLORS, UserRole } from '@/types';

const mockEmployees = [
    { id: 1, employeeId: 'TGP-0001', name: 'Bryan Alfuente', email: 'bryan.alfuente@tgp.com.ph', department: 'IT', position: 'System Developer', role: 'super_admin' as UserRole, type: 'regular', status: 'active', dateHired: 'Jan 15, 2024' },
    { id: 2, employeeId: 'TGP-0002', name: 'Maria Santos', email: 'maria.santos@tgp.com.ph', department: 'Operations', position: 'Branch Manager', role: 'admin' as UserRole, type: 'regular', status: 'active', dateHired: 'Jun 01, 2020' },
    { id: 3, employeeId: 'TGP-0003', name: 'Jose Reyes', email: 'jose.reyes@tgp.com.ph', department: 'Sales', position: 'Sales Supervisor', role: 'supervisor' as UserRole, type: 'regular', status: 'active', dateHired: 'Mar 15, 2021' },
    { id: 4, employeeId: 'TGP-0004', name: 'Ana Cruz', email: 'ana.cruz@tgp.com.ph', department: 'Sales', position: 'Pharmacy Assistant', role: 'employee_regular' as UserRole, type: 'regular', status: 'active', dateHired: 'Sep 01, 2022' },
    { id: 5, employeeId: 'TGP-0005', name: 'Pedro Garcia', email: 'pedro.garcia@tgp.com.ph', department: 'Logistics', position: 'Delivery Staff', role: 'employee_contractual' as UserRole, type: 'contractual', status: 'active', dateHired: 'Nov 01, 2024' },
    { id: 6, employeeId: 'TGP-0006', name: 'Liza Mendoza', email: 'liza.mendoza@tgp.com.ph', department: 'Pharmacy', position: 'Pharmacist', role: 'employee_regular' as UserRole, type: 'regular', status: 'on_leave', dateHired: 'Feb 20, 2019' },
];

export default function EmployeesPage() {
    const [searchQuery, setSearchQuery] = useState('');
    const [filterDepartment, setFilterDepartment] = useState('all');
    const [filterStatus, setFilterStatus] = useState('all');
    const [isModalOpen, setIsModalOpen] = useState(false);

    const filteredEmployees = mockEmployees.filter(emp => {
        const matchesSearch = emp.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            emp.employeeId.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesDept = filterDepartment === 'all' || emp.department === filterDepartment;
        const matchesStatus = filterStatus === 'all' || emp.status === filterStatus;
        return matchesSearch && matchesDept && matchesStatus;
    });

    const departments = [...new Set(mockEmployees.map(e => e.department))];

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-foreground">Employees</h2>
                    <p className="text-foreground-muted">Manage employee records and information</p>
                </div>
                <button
                    onClick={() => setIsModalOpen(true)}
                    className="btn-primary flex items-center gap-2 w-fit"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                    </svg>
                    Add Employee
                </button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="card">
                    <p className="text-sm text-foreground-muted">Total Employees</p>
                    <p className="text-3xl font-bold text-foreground">156</p>
                </div>
                <div className="card">
                    <p className="text-sm text-foreground-muted">Regular</p>
                    <p className="text-3xl font-bold text-tgp-red">142</p>
                </div>
                <div className="card">
                    <p className="text-sm text-foreground-muted">Contractual</p>
                    <p className="text-3xl font-bold text-tgp-blue">14</p>
                </div>
                <div className="card">
                    <p className="text-sm text-foreground-muted">On Leave</p>
                    <p className="text-3xl font-bold text-blue-400">3</p>
                </div>
            </div>

            {/* Filters */}
            <div className="card">
                <div className="flex flex-col md:flex-row gap-4">
                    <div className="flex-1 relative">
                        <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-foreground-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        <input
                            type="text"
                            placeholder="Search by name or ID..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="input pl-10"
                        />
                    </div>
                    <select
                        value={filterDepartment}
                        onChange={(e) => setFilterDepartment(e.target.value)}
                        className="input w-auto"
                    >
                        <option value="all">All Departments</option>
                        {departments.map(dept => (
                            <option key={dept} value={dept}>{dept}</option>
                        ))}
                    </select>
                    <select
                        value={filterStatus}
                        onChange={(e) => setFilterStatus(e.target.value)}
                        className="input w-auto"
                    >
                        <option value="all">All Status</option>
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                        <option value="on_leave">On Leave</option>
                    </select>
                </div>
            </div>

            {/* Employee Grid */}
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredEmployees.map((employee) => (
                    <div key={employee.id} className="card hover:border-tgp-red/50 cursor-pointer group">
                        <div className="flex items-start gap-4">
                            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-tgp-red to-tgp-blue flex items-center justify-center flex-shrink-0">
                                <span className="text-white text-lg font-bold">
                                    {employee.name.split(' ').map(n => n[0]).join('')}
                                </span>
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                    <h3 className="font-semibold text-foreground truncate">{employee.name}</h3>
                                    <span className={`badge text-xs ${employee.status === 'active' ? 'badge-success' :
                                            employee.status === 'on_leave' ? 'badge-info' : 'badge-error'
                                        }`}>
                                        {employee.status === 'on_leave' ? 'Leave' : employee.status}
                                    </span>
                                </div>
                                <p className="text-sm text-foreground-muted">{employee.position}</p>
                                <p className="text-xs text-foreground-muted font-mono">{employee.employeeId}</p>
                            </div>
                        </div>

                        <div className="mt-4 pt-4 border-t border-border space-y-2">
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-foreground-muted">Department</span>
                                <span className="text-foreground">{employee.department}</span>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-foreground-muted">Role</span>
                                <span className={`badge text-xs ${ROLE_COLORS[employee.role]}`}>
                                    {ROLE_DISPLAY_NAMES[employee.role]}
                                </span>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-foreground-muted">Type</span>
                                <span className={`badge text-xs ${employee.type === 'regular' ? 'badge-success' : 'badge-warning'
                                    }`}>
                                    {employee.type.charAt(0).toUpperCase() + employee.type.slice(1)}
                                </span>
                            </div>
                        </div>

                        {/* Hover actions */}
                        <div className="mt-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button className="flex-1 px-3 py-2 text-sm font-medium rounded-lg bg-background-tertiary hover:bg-tgp-red/20 hover:text-tgp-red transition-colors">
                                View Profile
                            </button>
                            <button className="px-3 py-2 rounded-lg bg-background-tertiary hover:bg-background-secondary transition-colors">
                                <svg className="w-4 h-4 text-foreground-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                </svg>
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {/* Add Employee Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
                    <div className="card w-full max-w-lg max-h-[90vh] overflow-y-auto animate-fade-in">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-semibold text-foreground">Add New Employee</h3>
                            <button
                                onClick={() => setIsModalOpen(false)}
                                className="p-2 rounded-lg hover:bg-background-tertiary transition-colors"
                            >
                                <svg className="w-5 h-5 text-foreground-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <form className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-foreground-muted mb-2">First Name</label>
                                    <input type="text" className="input" placeholder="Juan" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-foreground-muted mb-2">Last Name</label>
                                    <input type="text" className="input" placeholder="Dela Cruz" />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-foreground-muted mb-2">Email</label>
                                <input type="email" className="input" placeholder="juan.delacruz@tgp.com.ph" />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-foreground-muted mb-2">Department</label>
                                    <select className="input">
                                        <option>Sales</option>
                                        <option>Operations</option>
                                        <option>Pharmacy</option>
                                        <option>Logistics</option>
                                        <option>IT</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-foreground-muted mb-2">Position</label>
                                    <input type="text" className="input" placeholder="Pharmacy Assistant" />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-foreground-muted mb-2">Role</label>
                                    <select className="input">
                                        <option value="employee_regular">Employee</option>
                                        <option value="employee_contractual">Contractual</option>
                                        <option value="supervisor">Supervisor</option>
                                        <option value="admin">Admin</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-foreground-muted mb-2">Employment Type</label>
                                    <select className="input">
                                        <option>Regular</option>
                                        <option>Contractual</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-foreground-muted mb-2">Date Hired</label>
                                <input type="date" className="input" />
                            </div>

                            <div className="flex gap-3 pt-2">
                                <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary flex-1">
                                    Cancel
                                </button>
                                <button type="submit" className="btn-primary flex-1">
                                    Add Employee
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
