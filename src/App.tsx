import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';

function CurrentTime() {
  const [time, setTime] = useState(new Date());
  
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <>
      <p className="text-lg font-mono font-bold">
        {time.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
      </p>
      <p className="text-xs text-blue-200 uppercase">
        {time.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
      </p>
    </>
  );
}
import { AppProvider } from './context/AppContext';
import ScanPage from './pages/ScanPage';
import AdminPage from './pages/AdminPage';
import LoginPage from './pages/LoginPage';
import EmployeePage from './pages/EmployeePage';
import { useAppContext } from './context/AppContext';

function AppContent() {
  const { userRole, logout, darkMode, toggleDarkMode } = useAppContext();

  if (userRole === 'NONE') {
    return <LoginPage />;
  }

  return (
    <div className="h-screen bg-slate-100 flex flex-col font-sans text-slate-900 overflow-hidden">
      <header className="h-20 bg-[#003366] text-white flex items-center justify-between px-4 sm:px-8 border-b-4 border-[#FFD700] shadow-md z-10 shrink-0">
        <div className="flex items-center gap-2 sm:gap-4">
          <Link to="/" className="h-8 w-8 sm:h-10 sm:w-10 bg-white rounded-full flex items-center justify-center hover:scale-105 transition-transform shrink-0">
            <span className="text-[#003366] font-black text-lg sm:text-xl">W</span>
          </Link>
          <div className="hidden sm:block">
            <h1 className="text-xl font-bold tracking-tight uppercase">Warehouse ELNUSA BSD</h1>
            <p className="text-xs text-blue-200 uppercase tracking-widest leading-none">Employee Presence Management</p>
          </div>
          <div className="sm:hidden">
            <h1 className="text-sm font-bold tracking-tight uppercase leading-tight">Warehouse ELNUSA BSD</h1>
          </div>
        </div>
        <div className="flex items-center gap-2 sm:gap-6">
          <div className="text-right hidden sm:block">
            <CurrentTime />
          </div>
          
          <button 
            type="button"
            onClick={toggleDarkMode} 
            className="bg-white/10 hover:bg-white/20 border border-white/20 p-2 sm:px-3 sm:py-2 rounded text-sm transition-all flex items-center justify-center cursor-pointer shrink-0" 
            title="Toggle Night Mode"
          >
            {darkMode ? <Sun className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-400 no-invert" /> : <Moon className="w-4 h-4 sm:w-5 sm:h-5 text-blue-200" />}
          </button>

          {(userRole === 'ADMIN' || userRole === 'SECURITY') && (
            <Link to="/admin" className="bg-white/10 hover:bg-white/20 border border-white/20 p-2 sm:px-4 sm:py-2 rounded text-sm transition-all flex items-center gap-2 shrink-0" title="Dashboard">
              <svg className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20"><path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z"></path></svg>
              <span className="hidden sm:inline">DASHBOARD</span>
            </Link>
          )}
          <button onClick={logout} className="bg-rose-600 hover:bg-rose-700 text-white p-2 sm:px-4 sm:py-2 rounded transition-all font-bold flex items-center justify-center shrink-0" title="Logout">
            <span className="hidden sm:inline">LOGOUT</span>
            <svg className="w-4 h-4 sm:w-5 sm:h-5 sm:hidden" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path></svg>
          </button>
        </div>
      </header>
      <main className="flex-1 flex flex-col gap-6 p-6 overflow-hidden">
        <Routes>
           {userRole === 'EMPLOYEE' ? (
             <>
               <Route path="/" element={<EmployeePage />} />
               <Route path="*" element={<EmployeePage />} />
             </>
           ) : (
             <>
               <Route path="/" element={<ScanPage />} />
               {(userRole === 'ADMIN' || userRole === 'SECURITY') && <Route path="/admin" element={<AdminPage />} />}
               <Route path="*" element={<ScanPage />} />
             </>
           )}
        </Routes>
      </main>
      <footer className="h-10 bg-white border-t border-slate-200 px-6 flex items-center justify-between text-[10px] text-slate-400 font-bold shrink-0">
        <div className="flex gap-4">
          <span>SYSTEM STATUS: <span className="text-emerald-500 uppercase">Operational</span></span>
          <span>GATE ID: <span className="text-slate-600">HQ-NORTH-01</span></span>
        </div>
        <div className="flex gap-4 uppercase hidden sm:flex">
          <span>Database: <span className="text-slate-600">Local Sync Active</span></span>
        </div>
      </footer>
    </div>
  );
}

function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
