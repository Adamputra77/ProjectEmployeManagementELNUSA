import React from 'react';
import { useAppContext } from '../context/AppContext';
import { User, QrCode, Building, Clock, Activity, LogIn, LogOut } from 'lucide-react';

export default function EmployeePage() {
  const { loggedInEmployee, getEmployeeStatus, todayLogs, employees } = useAppContext();

  if (!loggedInEmployee) {
    return null;
  }
  
  // Ensure we use the latest employee data from Firestore since IDs might have changed during migration
  const liveEmployee = employees.find(e => e.qr_code === loggedInEmployee.qr_code) || loggedInEmployee;

  const currentStatus = getEmployeeStatus(liveEmployee.id);
  const employeeLogsToday = todayLogs
      .filter(log => log.employeeId === liveEmployee.id)
      .sort((a, b) => b.timestamp - a.timestamp);

  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(liveEmployee.qr_code)}`;


  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] font-sans">
      <div className="bg-white p-8 rounded-2xl shadow-xl border border-slate-200 max-w-sm w-full mx-auto relative overflow-hidden flex flex-col items-center">
        <div className="absolute top-0 left-0 w-full h-3 bg-[#003366]"></div>
        
        <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mb-4 mt-2">
          <User className="w-10 h-10 text-slate-400" />
        </div>
        
        <h1 className="text-2xl font-bold text-slate-800 text-center mb-1">{liveEmployee.name}</h1>
        <p className="text-sm font-medium text-slate-500 flex items-center gap-1 mb-6">
          <Building className="w-4 h-4" />
          {liveEmployee.department}
        </p>

        <div className="w-full bg-slate-50 p-6 rounded-xl border border-slate-100 flex flex-col items-center mb-6">
          <div className="bg-white p-3 rounded-xl shadow-sm mb-4">
             <img src={qrCodeUrl} alt={`QR Code for ${liveEmployee.name}`} className="w-48 h-48 object-contain" />
          </div>
          <p className="text-sm text-slate-400 font-mono tracking-wider">{liveEmployee.qr_code}</p>
          <p className="text-xs text-slate-400 mt-2 font-medium">Tunjukkan kode ini ke Security</p>
        </div>

        <div className="w-full bg-slate-50 rounded-xl border border-slate-100 p-4">
          <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider mb-3 flex items-center gap-2">
            <Activity className="w-4 h-4" />
            Status Hari Ini
          </h3>
          
          <div className="flex items-center justify-between mb-4">
             <span className="text-slate-600 font-medium">Status Saat Ini:</span>
             <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${
              currentStatus === 'IN' 
                ? 'bg-emerald-100 text-emerald-700 border-emerald-200' 
                : currentStatus === 'OUT'
                  ? 'bg-rose-100 text-rose-700 border-rose-200'
                  : 'bg-slate-100 text-slate-600 border-slate-200'
             }`}>
               {currentStatus === 'NONE' ? 'BELUM HADIR' : currentStatus === 'IN' ? 'DI DALAM' : 'SUDAH PULANG'}
             </span>
          </div>

          <div className="space-y-2">
            {employeeLogsToday.length === 0 ? (
              <p className="text-xs text-slate-400 text-center italic py-2">Belum ada aktivitas hari ini.</p>
            ) : (
              employeeLogsToday.slice(0, 3).map(log => (
                <div key={log.id} className="flex justify-between items-center text-sm py-1 border-b border-white last:border-0">
                  <div className="flex items-center gap-2">
                    {log.type === 'IN' ? <LogIn className="w-3 h-3 text-emerald-500" /> : <LogOut className="w-3 h-3 text-rose-500" />}
                    <span className="text-slate-600">{log.type === 'IN' ? 'Check In' : 'Check Out'}</span>
                  </div>
                  <span className="font-mono text-slate-500">{new Date(log.timestamp).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
