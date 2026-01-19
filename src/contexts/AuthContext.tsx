'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, UserRole } from '@/types';

// Mock users for demo
const MOCK_USERS: Record<UserRole, User> = {
    super_admin: {
        id: '1',
        employeeId: 'TGP-0001',
        firstName: 'Bryan',
        lastName: 'Alfuente',
        email: 'bryan.alfuente@tgp.com.ph',
        role: 'super_admin',
        employmentType: 'regular',
        department: 'IT',
        position: 'System Developer',
        dateHired: '2024-01-15',
        status: 'active',
    },
    admin: {
        id: '2',
        employeeId: 'TGP-0002',
        firstName: 'Maria',
        lastName: 'Santos',
        email: 'maria.santos@tgp.com.ph',
        role: 'admin',
        employmentType: 'regular',
        department: 'Operations',
        position: 'Branch Manager',
        dateHired: '2020-06-01',
        status: 'active',
    },
    supervisor: {
        id: '3',
        employeeId: 'TGP-0003',
        firstName: 'Jose',
        lastName: 'Reyes',
        email: 'jose.reyes@tgp.com.ph',
        role: 'supervisor',
        employmentType: 'regular',
        department: 'Sales',
        position: 'Sales Supervisor',
        dateHired: '2021-03-15',
        status: 'active',
    },
    employee_regular: {
        id: '4',
        employeeId: 'TGP-0004',
        firstName: 'Ana',
        lastName: 'Cruz',
        email: 'ana.cruz@tgp.com.ph',
        role: 'employee_regular',
        employmentType: 'regular',
        department: 'Sales',
        position: 'Pharmacy Assistant',
        dateHired: '2022-09-01',
        status: 'active',
    },
    employee_contractual: {
        id: '5',
        employeeId: 'TGP-0005',
        firstName: 'Pedro',
        lastName: 'Garcia',
        email: 'pedro.garcia@tgp.com.ph',
        role: 'employee_contractual',
        employmentType: 'contractual',
        department: 'Logistics',
        position: 'Delivery Staff',
        dateHired: '2024-11-01',
        status: 'active',
    },
};

interface AuthContextType {
    user: User | null;
    isLoading: boolean;
    login: (role: UserRole) => void;
    logout: () => void;
    hasPermission: (allowedRoles: UserRole[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        // Check for saved session
        const savedRole = localStorage.getItem('tgp_user_role') as UserRole | null;
        if (savedRole && MOCK_USERS[savedRole]) {
            setUser(MOCK_USERS[savedRole]);
        }
        setIsLoading(false);
    }, []);

    const login = (role: UserRole) => {
        const mockUser = MOCK_USERS[role];
        if (mockUser) {
            setUser(mockUser);
            localStorage.setItem('tgp_user_role', role);
        }
    };

    const logout = () => {
        setUser(null);
        localStorage.removeItem('tgp_user_role');
    };

    const hasPermission = (allowedRoles: UserRole[]): boolean => {
        if (!user) return false;
        return allowedRoles.includes(user.role);
    };

    return (
        <AuthContext.Provider value={{ user, isLoading, login, logout, hasPermission }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
