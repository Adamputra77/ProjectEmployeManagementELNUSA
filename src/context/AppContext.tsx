import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';
import { Employee, AttendanceLog, DailyStats } from '../types';
import { INITIAL_EMPLOYEES } from '../data';
import { db, auth } from '../firebase';
import { signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { collection, doc, setDoc, deleteDoc, onSnapshot } from 'firebase/firestore';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: any;
}
function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      isAnonymous: auth.currentUser?.isAnonymous,
    },
    operationType,
    path
  };
  console.warn('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}


export interface LoginHistory {
  id: string;
  role: 'SECURITY' | 'ADMIN' | 'EMPLOYEE';
  name: string;
  timestamp: number;
}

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
  editEmployee: (id: string, name: string, department: string, qr_code: string) => void;
  deleteEmployee: (id: string) => void;
  logs: AttendanceLog[];
  todayLogs: AttendanceLog[];
  stats: DailyStats;
  processScan: (qrCode: string) => Promise<{ success: boolean; employee?: Employee; type?: 'IN' | 'OUT'; message: string }>;
  clearTodayLogs: () => void;
  getEmployeeStatus: (employeeId: string) => 'IN' | 'OUT' | 'NONE';
  getEmployeesByStatus: (status: 'IN' | 'OUT') => Employee[];
  userRole: 'NONE' | 'SECURITY' | 'ADMIN' | 'EMPLOYEE';
  loggedInEmployee: Employee | null;
  login: (password: string, isEmployee?: boolean) => boolean;
  logout: () => void;
  maintenanceMode: boolean;
  toggleMaintenanceMode: () => void;
  bugReports: BugReport[];
  submitBugReport: (description: string, reporterName: string) => void;
  resolveBugReport: (id: string) => void;
  loginHistory: LoginHistory[];
  clearLoginHistory: () => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [logs, setLogs] = useState<AttendanceLog[]>([]);
  const [userRole, setUserRole] = useState<'NONE' | 'SECURITY' | 'ADMIN' | 'EMPLOYEE'>('NONE');
  const [loggedInEmployee, setLoggedInEmployee] = useState<Employee | null>(null);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [bugReports, setBugReports] = useState<BugReport[]>([]);
  const [loginHistory, setLoginHistory] = useState<LoginHistory[]>([]);
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    let unsubscribeAuth: any;
    let unsubEmployees: any;
    let unsubLogs: any;
    let unsubBugReports: any;
    let unsubLoginHistory: any;

    const setupFirebase = async () => {
      unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
        if (!user) {
          try {
            await signInAnonymously(auth);
          } catch(e: any) { 
            // Fallback to local data if anonymous auth is not enabled
            if (e && e.code === 'auth/admin-restricted-operation') {
              console.warn("Offline/Local mode: Anonymous Auth not enabled.", e.message);
            } else {
              console.warn("Firebase auth error, falling back to local mode:", e); 
            }
            let finalEmployees = [...INITIAL_EMPLOYEES];
            const savedV3 = localStorage.getItem('elnusa_employees_v3');
            if (savedV3) {
              try { finalEmployees = JSON.parse(savedV3); } catch (ignore) {}
            }
            setEmployees(finalEmployees);
            
            const savedLogs = localStorage.getItem('elnusa_logs');
            if (savedLogs) {
              try { setLogs(JSON.parse(savedLogs)); } catch(ignore){}
            }
          }
        } else {
          // Migration from local storage to Firebase
          const migrateLocalDataToFirebase = async () => {
            const migrated = localStorage.getItem('elnusa_firebase_migrated_v4');
            if (migrated === 'true') return;

            // Gather employees
            let finalEmployees = [...INITIAL_EMPLOYEES];

            const savedV3 = localStorage.getItem('elnusa_employees_v3');
            if (savedV3) {
              try { finalEmployees = JSON.parse(savedV3); } catch (e) {}
            }

            const recoverFromOldVersions = (storageKey: string) => {
              const oldData = localStorage.getItem(storageKey);
              if (oldData) {
                try {
                  const parsed = JSON.parse(oldData);
                  if (Array.isArray(parsed)) {
                    parsed.forEach((oldEmp: Employee) => {
                      if (!finalEmployees.find(e => e.qr_code === oldEmp.qr_code)) {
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

            const deduped: Employee[] = [];
            const seenQrCodes = new Set<string>();
            const seenIds = new Set<string>();

            finalEmployees.forEach(emp => {
              if (!seenQrCodes.has(emp.qr_code) && !seenIds.has(emp.id)) {
                seenQrCodes.add(emp.qr_code);
                seenIds.add(emp.id);
                deduped.push(emp);
              } else if (!seenQrCodes.has(emp.qr_code)) {
                seenQrCodes.add(emp.qr_code);
                const newId = `rec-${Math.random().toString(36).substring(2, 9)}-${Date.now()}`;
                seenIds.add(newId);
                deduped.push({ ...emp, id: newId });
              }
            });

            // Write to firestore
            for (const emp of deduped) {
              try {
                await setDoc(doc(db, 'employees', emp.id), {
                  name: emp.name,
                  department: emp.department,
                  qr_code: emp.qr_code
                });
              } catch(e) {}
            }

            // Also migrate logs
            const savedLogs = localStorage.getItem('elnusa_logs');
            if (savedLogs) {
              try {
                const parsedLogs = JSON.parse(savedLogs);
                for (const log of parsedLogs) {
                  await setDoc(doc(db, 'attendance_logs', log.id || `log-${Date.now()}-${Math.random()}`), {
                    employeeId: log.employeeId,
                    timestamp: log.timestamp,
                    type: log.type
                  });
                }
              } catch(e) {}
            }

            localStorage.setItem('elnusa_firebase_migrated_v4', 'true');
          };
          
          await migrateLocalDataToFirebase();

          unsubEmployees = onSnapshot(collection(db, 'employees'), (snapshot) => {
             const emps: Employee[] = [];
             snapshot.forEach(doc => { emps.push({ id: doc.id, ...doc.data() } as Employee) });
             setEmployees(emps);
          }, (error) => {
             console.warn("Failed to load employees from DB, falling back to local", error);
             setEmployees(INITIAL_EMPLOYEES);
             try { handleFirestoreError(error, OperationType.LIST, 'employees'); } catch(e) {}
          });

          unsubLogs = onSnapshot(collection(db, 'attendance_logs'), (snapshot) => {
             const items: AttendanceLog[] = [];
             snapshot.forEach(doc => items.push({ id: doc.id, ...doc.data() } as AttendanceLog));
             setLogs(items);
          }, (error) => {
             console.warn("Failed to load attendance_logs from DB, falling back to local", error);
             const savedLogs = localStorage.getItem('elnusa_logs');
             if (savedLogs) {
               try { setLogs(JSON.parse(savedLogs)); } catch(e){}
             }
             try { handleFirestoreError(error, OperationType.LIST, 'attendance_logs'); } catch(e) {}
          });

          unsubBugReports = onSnapshot(collection(db, 'bug_reports'), (snapshot) => {
             const items: BugReport[] = [];
             snapshot.forEach(doc => items.push({ id: doc.id, ...doc.data() } as BugReport));
             setBugReports(items);
          }, (error) => {
             try { handleFirestoreError(error, OperationType.LIST, 'bug_reports'); } catch(e) {}
          });

          unsubLoginHistory = onSnapshot(collection(db, 'login_history'), (snapshot) => {
             const items: LoginHistory[] = [];
             snapshot.forEach(doc => items.push({ id: doc.id, ...doc.data() } as LoginHistory));
             setLoginHistory(items);
          }, (error) => {
             try { handleFirestoreError(error, OperationType.LIST, 'login_history'); } catch(e) {}
          });
        }
      });
    };
    setupFirebase();

    // Still load preferences from local storage
    const savedRole = localStorage.getItem('elnusa_auth_role');
    if (savedRole === 'ADMIN' || savedRole === 'SECURITY' || savedRole === 'EMPLOYEE') {
      setUserRole(savedRole);
      if (savedRole === 'EMPLOYEE') {
        const savedEmp = localStorage.getItem('elnusa_auth_employee');
        if (savedEmp) {
          try { setLoggedInEmployee(JSON.parse(savedEmp)); } catch(e) {}
        }
      }
    }
    const savedMaintenance = localStorage.getItem('elnusa_maintenance');
    if (savedMaintenance === 'true') setMaintenanceMode(true);
    const savedDarkMode = localStorage.getItem('elnusa_dark_mode');
    if (savedDarkMode === 'true') {
      setDarkMode(true);
      document.documentElement.classList.add('night-mode');
    }

    return () => {
      if (unsubscribeAuth) unsubscribeAuth();
      if (unsubEmployees) unsubEmployees();
      if (unsubLogs) unsubLogs();
      if (unsubBugReports) unsubBugReports();
      if (unsubLoginHistory) unsubLoginHistory();
    };
  }, []);

  useEffect(() => {
    localStorage.setItem('elnusa_maintenance', maintenanceMode.toString());
  }, [maintenanceMode]);
  
  useEffect(() => {
    localStorage.setItem('elnusa_dark_mode', darkMode.toString());
    if (darkMode) {
      document.documentElement.classList.add('night-mode');
    } else {
      document.documentElement.classList.remove('night-mode');
    }
  }, [darkMode]);

  const addEmployee = async (name: string, department: string, qr_code: string) => {
    const id = Math.random().toString(36).substring(2, 9);
    try {
      await setDoc(doc(db, 'employees', id), { name, department, qr_code });
    } catch(e) { 
      try { handleFirestoreError(e, OperationType.CREATE, 'employees') } catch(ignore) {}
      setEmployees(prev => {
        const updated = [...prev, { id, name, department, qr_code }];
        localStorage.setItem('elnusa_employees_v3', JSON.stringify(updated));
        return updated;
      });
    }
  };

  const editEmployee = async (id: string, name: string, department: string, qr_code: string) => {
    try {
      await setDoc(doc(db, 'employees', id), { name, department, qr_code });
    } catch(e) { 
      try { handleFirestoreError(e, OperationType.UPDATE, 'employees/'+id) } catch(ignore) {}
      setEmployees(prev => {
        const updated = prev.map(emp => emp.id === id ? { ...emp, name, department, qr_code } : emp);
        localStorage.setItem('elnusa_employees_v3', JSON.stringify(updated));
        return updated;
      });
    }
  };

  const deleteEmployee = async (id: string) => {
    if (window.confirm('Hapus karyawan ini? Data log absensinya tetap ada, tapi namanya mungkin tidak tampil.')) {
      try {
        await deleteDoc(doc(db, 'employees', id));
      } catch(e) { 
        try { handleFirestoreError(e, OperationType.DELETE, 'employees/'+id) } catch(ignore) {}
        setEmployees(prev => {
          const updated = prev.filter(emp => emp.id !== id);
          localStorage.setItem('elnusa_employees_v3', JSON.stringify(updated));
          return updated;
        });
      }
    }
  };


  const login = (password: string, isEmployee: boolean = false) => {
    if (isEmployee) {
      // For employee, password is the QR code or Name or ID
      const searchStr = password.trim().toLowerCase();
      const employee = employees.find(emp => 
        emp.qr_code.toLowerCase() === searchStr || 
        emp.id === searchStr ||
        emp.name.toLowerCase() === searchStr
      );
      if (employee) {
        setUserRole('EMPLOYEE');
        setLoggedInEmployee(employee);
        localStorage.setItem('elnusa_auth_role', 'EMPLOYEE');
        localStorage.setItem('elnusa_auth_employee', JSON.stringify(employee));
        
        const id = Math.random().toString(36).substring(2, 9);
        setDoc(doc(db, 'login_history', id), {
          role: 'EMPLOYEE',
          name: employee.name,
          timestamp: Date.now()
        }).catch(e => handleFirestoreError(e, OperationType.CREATE, 'login_history'));

        return true;
      }
      return false;
    }

    if (password === 'admin123') {
      setUserRole('ADMIN');
      localStorage.setItem('elnusa_auth_role', 'ADMIN');

      const id = Math.random().toString(36).substring(2, 9);
      setDoc(doc(db, 'login_history', id), {
        role: 'ADMIN',
        name: 'Administrator',
        timestamp: Date.now()
      }).catch(e => handleFirestoreError(e, OperationType.CREATE, 'login_history'));

      return true;
    } else if (password === 'security123') {
      setUserRole('SECURITY');
      localStorage.setItem('elnusa_auth_role', 'SECURITY');

      const id = Math.random().toString(36).substring(2, 9);
      setDoc(doc(db, 'login_history', id), {
        role: 'SECURITY',
        name: 'Security Guard',
        timestamp: Date.now()
      }).catch(e => handleFirestoreError(e, OperationType.CREATE, 'login_history'));

      return true;
    }
    return false;
  };

  const logout = () => {
    setUserRole('NONE');
    setLoggedInEmployee(null);
    localStorage.removeItem('elnusa_auth_role');
    localStorage.removeItem('elnusa_auth_employee');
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

  // Sync local storage across tabs for offline mode testing
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'elnusa_logs' && e.newValue) {
        try { setLogs(JSON.parse(e.newValue)); } catch(ignore) {}
      }
      if (e.key === 'elnusa_employees_v3' && e.newValue) {
        try { setEmployees(JSON.parse(e.newValue)); } catch(ignore) {}
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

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

  const processScan = async (qrCode: string) => {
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

    try {
      await setDoc(doc(db, 'attendance_logs', newLog.id), {
        employeeId: newLog.employeeId,
        timestamp: newLog.timestamp,
        type: newLog.type
      });
    } catch(e) { 
      console.warn("Scan fallback mode active:", e);
      // Fallback if setDoc fails
      setLogs(prev => {
        const updated = [...prev, newLog];
        localStorage.setItem('elnusa_logs', JSON.stringify(updated));
        return updated;
      });
    }

    return {
      success: true,
      employee,
      type: nextStatus,
      message: nextStatus === 'IN' ? `Selamat Datang, ${employee.name}` : `Selamat Jalan, ${employee.name}`
    };
  };

  const clearTodayLogs = () => {
    if (window.confirm('Apakah Anda yakin ingin menghapus semua data absensi hari ini?')) {
      const todayLogsToDelete = todayLogs;
      todayLogsToDelete.forEach(async (log) => {
        try {
          await deleteDoc(doc(db, 'attendance_logs', log.id));
        } catch(e) { handleFirestoreError(e, OperationType.DELETE, 'attendance_logs/'+log.id); }
      });
    }
  };

  const toggleMaintenanceMode = () => {
    setMaintenanceMode(prev => !prev);
  };

  const submitBugReport = async (description: string, reporterName: string) => {
    const id = Math.random().toString(36).substring(2, 9);
    try {
      await setDoc(doc(db, 'bug_reports', id), {
        timestamp: Date.now(),
        description,
        reporterName,
        status: 'OPEN'
      });
    } catch(e) { handleFirestoreError(e, OperationType.CREATE, 'bug_reports'); }
  };

  const resolveBugReport = async (id: string) => {
    const bug = bugReports.find(b => b.id === id);
    if (bug) {
      try {
        await setDoc(doc(db, 'bug_reports', id), {
          timestamp: bug.timestamp,
          description: bug.description,
          reporterName: bug.reporterName,
          status: 'RESOLVED'
        });
      } catch(e) { handleFirestoreError(e, OperationType.UPDATE, 'bug_reports/'+id); }
    }
  };

  const clearLoginHistory = () => {
    if (window.confirm('Apakah Anda yakin ingin menghapus semua riwayat login sistem?')) {
      loginHistory.forEach(async (history) => {
        try {
          await deleteDoc(doc(db, 'login_history', history.id));
        } catch(e) { handleFirestoreError(e, OperationType.DELETE, 'login_history/'+history.id); }
      });
    }
  };

  const toggleDarkMode = () => {
    console.log("Toggling dark mode:", !darkMode);
    setDarkMode(prev => !prev);
  };

  return (
    <AppContext.Provider value={{
      employees,
      addEmployee,
      editEmployee,
      deleteEmployee,
      logs,
      todayLogs,
      stats,
      processScan,
      clearTodayLogs,
      getEmployeeStatus,
      getEmployeesByStatus,
      userRole,
      loggedInEmployee,
      login,
      logout,
      maintenanceMode,
      toggleMaintenanceMode,
      bugReports,
      submitBugReport,
      resolveBugReport,
      loginHistory,
      clearLoginHistory,
      darkMode,
      toggleDarkMode,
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
