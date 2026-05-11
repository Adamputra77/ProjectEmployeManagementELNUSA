import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';
import { Employee, AttendanceLog, DailyStats } from '../types';
import { INITIAL_EMPLOYEES } from '../data';

export interface BugReport {
  id: string;
  timestamp: number;
  description: string;
  reporterName: string;
  status: 'OPEN' | 'RESOLVED';
}

interface AppContextType {
  employees: Employee[];
  addEmployee: (name: string, department: string, qr_code: string) => void;
  deleteEmployee: (id: string) => void;
  logs: AttendanceLog[];
  todayLogs: AttendanceLog[];
  stats: DailyStats;
  processScan: (qrCode: string) => { success: boolean; employee?: Employee; type?: 'IN' | 'OUT'; message: string };
  clearTodayLogs: () => void;
  getEmployeeStatus: (employeeId: string) => 'IN' | 'OUT' | 'NONE';
  getEmployeesByStatus: (status: 'IN' | 'OUT') => Employee[];
  userRole: 'NONE' | 'SECURITY' | 'ADMIN';
  login: (password: string) => boolean;
  logout: () => void;
  maintenanceMode: boolean;
  toggleMaintenanceMode: () => void;
  bugReports: BugReport[];
  submitBugReport: (description: string, reporterName: string) => void;
  resolveBugReport: (id: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [logs, setLogs] = useState<AttendanceLog[]>([]);
  const [userRole, setUserRole] = useState<'NONE' | 'SECURITY' | 'ADMIN'>('NONE');
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [bugReports, setBugReports] = useState<BugReport[]>([]);

  // Load from local storage on mount
  useEffect(() => {
    let finalEmployees = [...INITIAL_EMPLOYEES];

    // Load from v3
    const savedV3 = localStorage.getItem('elnusa_employees_v3');
    if (savedV3) {
      try {
        finalEmployees = JSON.parse(savedV3);
      } catch (e) {
        console.error("Failed to parse v3");
      }
    }

    // Recover manually added employees from v2 and v1 that might have been lost
    const recoverFromOldVersions = (storageKey: string) => {
      const oldData = localStorage.getItem(storageKey);
      if (oldData) {
        try {
          const parsed = JSON.parse(oldData);
          if (Array.isArray(parsed)) {
            parsed.forEach((oldEmp: Employee) => {
              // Only add if QR code doesn't already exist in our current database
              if (!finalEmployees.find(e => e.qr_code === oldEmp.qr_code)) {
                // Generate a guaranteed unique ID to prevent React key collision
                const uniqueId = `rec-${Math.random().toString(36).substring(2, 9)}-${Date.now()}`;
                finalEmployees.push({ ...oldEmp, id: uniqueId });
              }
            });
          }
        } catch(e) {}
      }
    };

    recoverFromOldVersions('elnusa_employees_v2');
    recoverFromOldVersions('elnusa_employees');

    // Deduplicate just in case duplicate IDs got into the array
    const deduped: Employee[] = [];
    const seenQrCodes = new Set<string>();
    const seenIds = new Set<string>();

    finalEmployees.forEach(emp => {
      if (!seenQrCodes.has(emp.qr_code) && !seenIds.has(emp.id)) {
        seenQrCodes.add(emp.qr_code);
        seenIds.add(emp.id);
        deduped.push(emp);
      } else if (!seenQrCodes.has(emp.qr_code)) {
        // If QR code is new but ID is duped, assign new ID
        seenQrCodes.add(emp.qr_code);
        const newId = `rec-${Math.random().toString(36).substring(2, 9)}-${Date.now()}`;
        seenIds.add(newId);
        deduped.push({ ...emp, id: newId });
      }
    });

    setEmployees(deduped);
    localStorage.setItem('elnusa_employees_v3', JSON.stringify(deduped));

    const savedLogs = localStorage.getItem('elnusa_logs');
    if (savedLogs) {
      try {
        setLogs(JSON.parse(savedLogs));
      } catch (e) {
        console.error("Failed to parse logs from local storage");
      }
    }
    
    const savedRole = localStorage.getItem('elnusa_auth_role');
    if (savedRole === 'ADMIN' || savedRole === 'SECURITY') {
      setUserRole(savedRole);
    }

    const savedMaintenance = localStorage.getItem('elnusa_maintenance');
    if (savedMaintenance === 'true') setMaintenanceMode(true);

    const savedBugs = localStorage.getItem('elnusa_bugs');
    if (savedBugs) {
      try {
        setBugReports(JSON.parse(savedBugs));
      } catch (e) {}
    }
  }, []);

  // Save to local storage whenever logs change
  useEffect(() => {
    localStorage.setItem('elnusa_logs', JSON.stringify(logs));
  }, [logs]);

  useEffect(() => {
    localStorage.setItem('elnusa_bugs', JSON.stringify(bugReports));
  }, [bugReports]);

  useEffect(() => {
    localStorage.setItem('elnusa_maintenance', maintenanceMode.toString());
  }, [maintenanceMode]);

  useEffect(() => {
    if (employees.length > 0) {
      localStorage.setItem('elnusa_employees_v3', JSON.stringify(employees));
    }
  }, [employees]);

  const addEmployee = (name: string, department: string, qr_code: string) => {
    const newEmp: Employee = {
      id: Math.random().toString(36).substring(2, 9),
      name,
      department,
      qr_code
    };
    setEmployees(prev => [...prev, newEmp]);
  };

  const deleteEmployee = (id: string) => {
    if (window.confirm('Hapus karyawan ini? Data log absensinya tetap ada, tapi namanya mungkin tidak tampil.')) {
      setEmployees(prev => prev.filter(e => e.id !== id));
    }
  };

  const login = (password: string) => {
    if (password === 'admin123') {
      setUserRole('ADMIN');
      localStorage.setItem('elnusa_auth_role', 'ADMIN');
      return true;
    } else if (password === 'security123') {
      setUserRole('SECURITY');
      localStorage.setItem('elnusa_auth_role', 'SECURITY');
      return true;
    }
    return false;
  };

  const logout = () => {
    setUserRole('NONE');
    localStorage.removeItem('elnusa_auth_role');
  };

  // Helper to determine if a timestamp is from today
  const isToday = (timestamp: number) => {
    const today = new Date();
    const date = new Date(timestamp);
    return date.getDate() === today.getDate() &&
           date.getMonth() === today.getMonth() &&
           date.getFullYear() === today.getFullYear();
  };

  const todayLogs = useMemo(() => logs.filter(log => isToday(log.timestamp)), [logs]);

  // Determine an employee's current status for *today* based on their latest action
  const getEmployeeStatus = (employeeId: string): 'IN' | 'OUT' | 'NONE' => {
    const employeeLogsToday = todayLogs
      .filter(log => log.employeeId === employeeId)
      .sort((a, b) => b.timestamp - a.timestamp); // Sort descending

    if (employeeLogsToday.length === 0) return 'NONE';
    return employeeLogsToday[0].type;
  };

  const stats = useMemo<DailyStats>(() => {
    let totalIn = 0;
    let currentIn = 0;
    let currentOut = 0;

    employees.forEach(emp => {
      const status = getEmployeeStatus(emp.id);
      if (status !== 'NONE') {
        totalIn++; // They have visited today at least once
        if (status === 'IN') {
          currentIn++;
        } else if (status === 'OUT') {
          currentOut++;
        }
      }
    });

    return {
      totalIn: totalIn, // Total unique visitors today
      currentOut: currentOut,
      pob: currentIn // Currently inside
    };
  }, [todayLogs, employees]);

  const getEmployeesByStatus = (status: 'IN' | 'OUT'): Employee[] => {
    return employees.filter(emp => getEmployeeStatus(emp.id) === status);
  };

  const processScan = (qrCode: string) => {
    const searchStr = qrCode.trim().toLowerCase();
    const employee = employees.find(emp => 
      emp.qr_code.toLowerCase() === searchStr || 
      emp.id === searchStr ||
      emp.name.toLowerCase() === searchStr
    );

    if (!employee) {
      return { success: false, message: 'Karyawan tidak ditemukan' };
    }

    const currentStatus = getEmployeeStatus(employee.id);
    let nextStatus: 'IN' | 'OUT' = 'IN';

    // Toggle logic
    if (currentStatus === 'IN') {
      nextStatus = 'OUT';
    } else {
      nextStatus = 'IN';
    }

    const newLog: AttendanceLog = {
      id: Math.random().toString(36).substring(2, 9),
      employeeId: employee.id,
      timestamp: Date.now(),
      type: nextStatus,
    };

    setLogs(prev => [...prev, newLog]);

    return {
      success: true,
      employee,
      type: nextStatus,
      message: nextStatus === 'IN' ? `Selamat Datang, ${employee.name}` : `Selamat Jalan, ${employee.name}`
    };
  };

  const clearTodayLogs = () => {
    if (window.confirm('Apakah Anda yakin ingin menghapus semua data absensi hari ini?')) {
      const nonTodayLogs = logs.filter(log => !isToday(log.timestamp));
      setLogs(nonTodayLogs);
    }
  };

  const toggleMaintenanceMode = () => {
    setMaintenanceMode(prev => !prev);
  };

  const submitBugReport = (description: string, reporterName: string) => {
    const newReport: BugReport = {
      id: Math.random().toString(36).substring(2, 9),
      timestamp: Date.now(),
      description,
      reporterName,
      status: 'OPEN'
    };
    setBugReports(prev => [newReport, ...prev]);
  };

  const resolveBugReport = (id: string) => {
    setBugReports(prev => prev.map(bug => 
      bug.id === id ? { ...bug, status: 'RESOLVED' } : bug
    ));
  };

  return (
    <AppContext.Provider value={{
      employees,
      addEmployee,
      deleteEmployee,
      logs,
      todayLogs,
      stats,
      processScan,
      clearTodayLogs,
      getEmployeeStatus,
      getEmployeesByStatus,
      userRole,
      login,
      logout,
      maintenanceMode,
      toggleMaintenanceMode,
      bugReports,
      submitBugReport,
      resolveBugReport,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
}
