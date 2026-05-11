import React, { useState, useMemo } from 'react';
import { useAppContext } from '../context/AppContext';
import { Download, IterationCcw, Lock, ArrowRightLeft, Calendar, Users, Plus, Trash2, AlertTriangle, Bug, CheckCircle2, ShieldAlert } from 'lucide-react';

export default function AdminPage() {
  const { logs, employees, clearTodayLogs, addEmployee, deleteEmployee, userRole, maintenanceMode, toggleMaintenanceMode, bugReports, submitBugReport, resolveBugReport } = useAppContext();
  const [filterDept, setFilterDept] = useState('All');
  const [activeTab, setActiveTab] = useState<'logs' | 'employees' | 'maintenance'>('logs');
  
  // New Employee Form State
  const [newEmpName, setNewEmpName] = useState('');
  const [newEmpDept, setNewEmpDept] = useState('');
  const [newEmpQR, setNewEmpQR] = useState('');

  // Bug Report Form State
  const [bugDescription, setBugDescription] = useState('');

  // Date filter: defaults to today
  const todayString = new Date().toISOString().split('T')[0];
  const [selectedDate, setSelectedDate] = useState(todayString);

  // Helper to get status of an employee on a specific date
  const getEmployeeStatusOnDate = (employeeId: string, dateStr: string): 'IN' | 'OUT' | 'NONE' => {
    const dayLogs = logs
      .filter(log => new Date(log.timestamp).toISOString().split('T')[0] === dateStr)
      .filter(log => log.employeeId === employeeId)
      .sort((a, b) => b.timestamp - a.timestamp);

    if (dayLogs.length === 0) return 'NONE';
    return dayLogs[0].type;
  };

  const getEmployeesByStatusOnDate = (status: 'IN' | 'OUT', dateStr: string) => {
    return employees.filter(emp => getEmployeeStatusOnDate(emp.id, dateStr) === status);
  };

  const inEmployees = getEmployeesByStatusOnDate('IN', selectedDate);
  const outEmployees = getEmployeesByStatusOnDate('OUT', selectedDate);
  
  const displayLogs = useMemo(() => {
    return logs.filter(log => new Date(log.timestamp).toISOString().split('T')[0] === selectedDate);
  }, [logs, selectedDate]);

  const handleExportCSV = () => {
    const headers = ['Waktu', 'Tanggal', 'ID Karyawan', 'Nama', 'Departemen', 'Status'];
    const rows = displayLogs.map(log => {
      const emp = employees.find(e => e.id === log.employeeId);
      const logDate = new Date(log.timestamp);
      const time = logDate.toLocaleTimeString();
      const date = logDate.toLocaleDateString();
      return [time, date, emp?.qr_code || '-', emp?.name || 'Unknown', emp?.department || '-', log.type];
    });

    const csvContent = "data:text/csv;charset=utf-8," 
      + headers.join(",") + "\n"
      + rows.map(e => e.join(",")).join("\n");

    const decodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", decodedUri);
    link.setAttribute("download", `log_absensi_${selectedDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const departments = ['All', ...new Set(employees.map(e => e.department))];

  const filteredLogs = displayLogs.filter(log => {
    if (filterDept === 'All') return true;
    const emp = employees.find(e => e.id === log.employeeId);
    return emp?.department === filterDept;
  }).sort((a,b) => b.timestamp - a.timestamp);

  const isToday = selectedDate === todayString;

  const handleAddEmployee = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmpName || !newEmpDept || !newEmpQR) return;
    addEmployee(newEmpName, newEmpDept, newEmpQR);
    setNewEmpName('');
    setNewEmpDept('');
    setNewEmpQR('');
  };

  return (
    <div className="w-full h-full overflow-y-auto max-w-7xl mx-auto space-y-8 pb-12 pr-2">
      
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Dashboard Control</h1>
          <p className="text-gray-500 text-sm mt-1">Kelola data absensi karyawan</p>
        </div>
        <div className="flex gap-4">
          <button 
            onClick={() => setActiveTab('logs')}
            className={`px-4 py-2 rounded-md font-medium text-sm transition-colors ${activeTab === 'logs' ? 'bg-[#003366] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            Log Absensi
          </button>
          <button 
             onClick={() => setActiveTab('employees')}
             className={`px-4 py-2 rounded-md font-medium text-sm transition-colors ${activeTab === 'employees' ? 'bg-[#003366] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            Data Karyawan
          </button>
          <button 
             onClick={() => setActiveTab('maintenance')}
             className={`px-4 py-2 rounded-md font-medium text-sm transition-colors flex items-center gap-2 ${activeTab === 'maintenance' ? 'bg-amber-600 text-white' : 'bg-amber-50 text-amber-700 hover:bg-amber-100'}`}
          >
            <AlertTriangle className="w-4 h-4" />
            Maintenance
          </button>
        </div>
      </div>

      {activeTab === 'logs' && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
          <div className="flex flex-wrap gap-3 items-center justify-end">
            <div className="flex items-center gap-2 bg-gray-50 px-3 py-2 rounded-md border border-gray-200">
              <Calendar className="w-4 h-4 text-gray-400" />
              <input 
                type="date" 
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-transparent border-none outline-none text-sm font-medium text-gray-700"
              />
            </div>
            <button 
              onClick={handleExportCSV}
              className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md font-medium text-sm transition-colors"
            >
              <Download className="w-4 h-4" /> Export CSV
            </button>
            {isToday && (
              <button 
                onClick={clearTodayLogs}
                className="flex items-center gap-2 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 px-4 py-2 rounded-md font-medium text-sm transition-colors"
              >
                <IterationCcw className="w-4 h-4" /> Reset Data Hari Ini
              </button>
            )}
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Logs Table */}
            <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col h-[600px]">
          <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
            <h2 className="font-semibold text-gray-700 flex items-center gap-2">
              <ArrowRightLeft className="w-4 h-4" /> Log pada {selectedDate} ({filteredLogs.length})
            </h2>
            <select 
              value={filterDept} 
              onChange={(e) => setFilterDept(e.target.value)}
              className="text-sm border-gray-300 rounded-md py-1.5 focus:ring-blue-500 focus:border-blue-500 bg-white"
            >
              {departments.map(dept => (
                <option key={dept} value={dept}>{dept}</option>
              ))}
            </select>
          </div>
          <div className="overflow-y-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead className="bg-gray-50 sticky top-0">
                <tr className="text-sm text-gray-500">
                  <th className="py-3 px-4 font-medium border-b border-gray-100">Waktu</th>
                  <th className="py-3 px-4 font-medium border-b border-gray-100">Nama</th>
                  <th className="py-3 px-4 font-medium border-b border-gray-100">Departemen</th>
                  <th className="py-3 px-4 font-medium border-b border-gray-100">Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-gray-400 text-sm">Belum ada log pada tanggal tersebut</td>
                  </tr>
                ) : (
                  filteredLogs.map(log => {
                    const emp = employees.find(e => e.id === log.employeeId);
                    return (
                      <tr key={log.id} className="hover:bg-gray-50/50 transition-colors">
                        <td className="py-3 px-4 border-b border-gray-50 text-sm whitespace-nowrap">
                          {new Date(log.timestamp).toLocaleTimeString('id-ID', { hour: '2-digit', minute:'2-digit', second:'2-digit' })}
                        </td>
                        <td className="py-3 px-4 border-b border-gray-50 font-medium text-gray-800">
                          {emp?.name || 'Unknown'} <span className="text-xs text-gray-400 font-normal ml-1">({emp?.qr_code})</span>
                        </td>
                        <td className="py-3 px-4 border-b border-gray-50 text-sm text-gray-600">
                          {emp?.department || '-'}
                        </td>
                        <td className="py-3 px-4 border-b border-gray-50">
                          <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-semibold ${
                            log.type === 'IN' ? 'bg-blue-50 text-blue-700 border border-blue-100' : 'bg-red-50 text-red-700 border border-red-100'
                          }`}>
                            {log.type}
                          </span>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

          {/* Live Status Panels */}
          <div className="space-y-6">
            
            {/* People Inside */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col max-h-[290px]">
               <div className="p-4 border-b border-gray-100 bg-blue-50/50 flex justify-between items-center">
                 <h3 className="font-semibold text-blue-800">Sedang Di Dalam (IN)</h3>
                 <span className="bg-blue-600 text-white text-xs font-bold px-2 py-1 rounded-full">{inEmployees.length}</span>
               </div>
               <div className="p-2 overflow-y-auto flex-1">
                  {inEmployees.length === 0 ? (
                    <p className="text-center text-gray-400 text-sm py-4">Kosong</p>
                  ) : (
                    <ul className="space-y-1">
                      {inEmployees.map(emp => (
                        <li key={emp.id} className="px-3 py-2 hover:bg-gray-50 rounded-md flex justify-between items-center text-sm">
                          <span className="font-medium text-gray-700">{emp.name}</span>
                          <span className="text-xs text-gray-400">{emp.department}</span>
                        </li>
                      ))}
                    </ul>
                  )}
               </div>
            </div>

            {/* People Outside (Visited) */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col max-h-[290px]">
               <div className="p-4 border-b border-gray-100 bg-red-50/50 flex justify-between items-center">
                 <h3 className="font-semibold text-red-800">Sedang Di Luar (OUT)</h3>
                 <span className="bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full">{outEmployees.length}</span>
               </div>
               <div className="p-2 overflow-y-auto flex-1">
                  {outEmployees.length === 0 ? (
                    <p className="text-center text-gray-400 text-sm py-4">Kosong / Belum ada yang keluar</p>
                  ) : (
                    <ul className="space-y-1">
                      {outEmployees.map(emp => (
                        <li key={emp.id} className="px-3 py-2 hover:bg-gray-50 rounded-md flex justify-between items-center text-sm">
                          <span className="font-medium text-gray-700">{emp.name}</span>
                          <span className="text-xs text-gray-400">{emp.department}</span>
                        </li>
                      ))}
                    </ul>
                  )}
               </div>
            </div>

          </div>

        </div>
        </div>
      )}

      {activeTab === 'employees' && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
           <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
             
             {/* Tambah Karyawan */}
             <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col h-fit">
                <div className="p-4 border-b border-gray-100 bg-slate-50">
                  <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                    <Plus className="w-4 h-4" /> Registrasi Karyawan
                  </h3>
                </div>
                <div className="p-6">
                  <form onSubmit={handleAddEmployee} className="space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1">Nama Lengkap</label>
                      <input 
                        required
                        type="text" 
                        value={newEmpName}
                        onChange={e => setNewEmpName(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 outline-none text-sm"
                        placeholder="Contoh: Budi Santoso"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1">Departemen</label>
                      <input 
                        required
                        type="text" 
                        value={newEmpDept}
                        onChange={e => setNewEmpDept(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 outline-none text-sm"
                        placeholder="Contoh: Drilling"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1">ID QR / Barcode</label>
                      <input 
                        required
                        type="text" 
                        value={newEmpQR}
                        onChange={e => setNewEmpQR(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 outline-none text-sm font-mono"
                        placeholder="Contoh: EMP-009"
                      />
                    </div>
                    <button type="submit" className="w-full bg-[#003366] text-white py-2 rounded-md hover:bg-blue-900 transition-colors text-sm font-medium mt-4">
                      Simpan Karyawan
                    </button>
                  </form>
                </div>
             </div>

             {/* Daftar Karyawan */}
             <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col h-[600px]">
                <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-slate-50">
                  <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                    <Users className="w-4 h-4" /> Daftar Karyawan Aktif
                  </h3>
                  <span className="text-xs font-medium bg-blue-100 text-blue-700 px-2 py-1 rounded-full">{employees.length} Orang</span>
                </div>
                <div className="overflow-y-auto flex-1 p-2">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-white sticky top-0 border-b border-gray-100">
                      <tr className="text-gray-500 font-medium">
                        <th className="p-3">Nama Lengkap</th>
                        <th className="p-3">Departemen</th>
                        <th className="p-3">QR ID</th>
                        <th className="p-3 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {employees.map(emp => (
                        <tr key={emp.id} className="hover:bg-slate-50 transition-colors">
                          <td className="p-3 font-medium text-gray-800">{emp.name}</td>
                          <td className="p-3 text-gray-600">{emp.department}</td>
                          <td className="p-3 font-mono text-xs text-gray-500">{emp.qr_code}</td>
                          <td className="p-3 text-right">
                            <button 
                              onClick={() => deleteEmployee(emp.id)}
                              className="text-red-500 hover:text-red-700 hover:bg-red-50 p-2 rounded-md transition-colors"
                              title="Hapus Karyawan"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                      {employees.length === 0 && (
                        <tr>
                          <td colSpan={4} className="p-8 text-center text-gray-400 italic">Belum ada data karyawan</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
             </div>

           </div>
        </div>
      )}

      {activeTab === 'maintenance' && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Bug Reporting Form for all roles */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col">
              <div className="p-4 border-b border-gray-100 bg-gray-50/50 flex items-center gap-2">
                <Bug className="w-5 h-5 text-gray-700" />
                <h2 className="font-semibold text-gray-700">Lapor Bug & Masalah</h2>
              </div>
              <div className="p-6">
                <form 
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!bugDescription.trim()) return;
                    submitBugReport(bugDescription, userRole);
                    setBugDescription('');
                  }}
                  className="space-y-4"
                >
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Deskripsi Masalah</label>
                    <textarea 
                      value={bugDescription}
                      onChange={(e) => setBugDescription(e.target.value)}
                      placeholder="Jelaskan masalah atau bug yang terjadi..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#003366] text-sm h-32 resize-none"
                    />
                  </div>
                  <button 
                    type="submit"
                    className="w-full bg-[#003366] hover:bg-[#002244] text-white px-4 py-2 rounded-md font-medium text-sm transition-colors flex items-center justify-center gap-2"
                  >
                    Kirim Laporan
                  </button>
                </form>
              </div>
            </div>

            {/* Admin Controls */}
            {userRole === 'ADMIN' && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col">
                <div className="p-4 border-b border-gray-100 bg-gray-50/50 flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-amber-600" />
                  <h2 className="font-semibold text-gray-700">Sistem Maintenance Mode</h2>
                </div>
                <div className="p-6 flex flex-col items-center justify-center h-full text-center space-y-4">
                  <p className="text-gray-600 text-sm max-w-sm">
                    Mengaktifkan mode ini akan menonaktifkan fitur scan bagi seluruh karyawan, termasuk Security, dan akan memunculkan layar 'Dalam Perbaikan' pada tab scanner.
                  </p>
                  <button 
                    onClick={toggleMaintenanceMode}
                    className={`px-6 py-3 rounded-md font-bold text-sm transition-colors flex items-center gap-2 ${
                      maintenanceMode 
                        ? 'bg-rose-600 hover:bg-rose-700 text-white' 
                        : 'bg-amber-500 hover:bg-amber-600 text-white'
                    }`}
                  >
                    {maintenanceMode ? (
                      <>Nonaktifkan Maintenance Mode</>
                    ) : (
                      <>Aktifkan Maintenance Mode</>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* List of Bug Reports */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-4 border-b border-gray-100 bg-gray-50/50">
              <h2 className="font-semibold text-gray-700">Riwayat Laporan Masalah</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50/50 text-gray-500 uppercase text-xs">
                    <th className="p-4 font-semibold border-b border-gray-100">Waktu</th>
                    <th className="p-4 font-semibold border-b border-gray-100">Pelapor</th>
                    <th className="p-4 font-semibold border-b border-gray-100">Deskripsi</th>
                    <th className="p-4 font-semibold border-b border-gray-100 text-center">Status</th>
                    {userRole === 'ADMIN' && (
                      <th className="p-4 font-semibold border-b border-gray-100 text-center">Aksi</th>
                    )}
                  </tr>
                </thead>
                <tbody className="text-sm divide-y divide-gray-100">
                  {bugReports.map(bug => (
                    <tr key={bug.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="p-4 whitespace-nowrap text-gray-500">
                        {new Date(bug.timestamp).toLocaleString('id-ID')}
                      </td>
                      <td className="p-4 font-medium text-gray-700">{bug.reporterName}</td>
                      <td className="p-4 text-gray-600 min-w-[200px] max-w-xs truncate" title={bug.description}>
                        {bug.description}
                      </td>
                      <td className="p-4 text-center">
                        <span className={`px-2 py-1 text-[10px] uppercase tracking-wider font-bold rounded-full ${
                          bug.status === 'RESOLVED' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                        }`}>
                          {bug.status}
                        </span>
                      </td>
                      {userRole === 'ADMIN' && (
                        <td className="p-4 text-center">
                          {bug.status === 'OPEN' && (
                            <button 
                              onClick={() => resolveBugReport(bug.id)}
                              className="text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 p-2 rounded-md transition-colors"
                              title="Tandai Selesai"
                            >
                              <CheckCircle2 className="w-5 h-5 mx-auto" />
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                  {bugReports.length === 0 && (
                     <tr>
                       <td colSpan={userRole === 'ADMIN' ? 5 : 4} className="p-8 text-center text-gray-400 italic">Belum ada laporan masalah</td>
                     </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
