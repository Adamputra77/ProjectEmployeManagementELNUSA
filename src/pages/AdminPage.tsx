import React, { useState, useMemo, useRef } from 'react';
import { useAppContext } from '../context/AppContext';
import { Download, IterationCcw, Lock, ArrowRightLeft, Calendar, Users, Plus, Trash2, AlertTriangle, Bug, CheckCircle2, ShieldAlert, QrCode as QrIcon, Printer, X, User, Search, Edit2, Save } from 'lucide-react';
import { Employee } from '../types';

export default function AdminPage() {
  const { logs, employees, clearTodayLogs, addEmployee, editEmployee, deleteEmployee, userRole, maintenanceMode, toggleMaintenanceMode, bugReports, submitBugReport, resolveBugReport, loginHistory, clearLoginHistory } = useAppContext();
  const [filterDept, setFilterDept] = useState('All');
  const [activeTab, setActiveTab] = useState<'logs' | 'employees' | 'maintenance' | 'sessions'>('logs');
  
  // New Employee Form State
  const [newEmpName, setNewEmpName] = useState('');
  const [newEmpDept, setNewEmpDept] = useState('');
  const [newEmpQR, setNewEmpQR] = useState('');
  const [searchEmployeeQuery, setSearchEmployeeQuery] = useState('');

  // Print QR Modal State
  const [selectedQR, setSelectedQR] = useState<Employee | null>(null);

  // Edit Employee State
  const [editingEmployeeId, setEditingEmployeeId] = useState<string | null>(null);
  const [editEmpName, setEditEmpName] = useState('');
  const [editEmpDept, setEditEmpDept] = useState('');
  const [editEmpQR, setEditEmpQR] = useState('');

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

  const handleStartEdit = (emp: Employee) => {
    setEditingEmployeeId(emp.id);
    setEditEmpName(emp.name);
    setEditEmpDept(emp.department);
    setEditEmpQR(emp.qr_code);
  };

  const handleSaveEdit = () => {
    if (editingEmployeeId && editEmpName && editEmpDept && editEmpQR) {
      editEmployee(editingEmployeeId, editEmpName, editEmpDept, editEmpQR);
      setEditingEmployeeId(null);
    }
  };

  const handleCancelEdit = () => {
    setEditingEmployeeId(null);
  };

  const filteredEmployeesList = useMemo(() => {
    const query = searchEmployeeQuery.toLowerCase();
    return employees.filter(emp => 
      emp.name.toLowerCase().includes(query) ||
      emp.department.toLowerCase().includes(query) ||
      emp.qr_code.toLowerCase().includes(query)
    );
  }, [employees, searchEmployeeQuery]);

  return (
    <div className="w-full h-full overflow-y-auto max-w-7xl mx-auto space-y-8 pb-12 pr-2">
      
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-800">Dashboard Control</h1>
          <p className="text-gray-500 text-sm mt-1">Kelola data absensi karyawan</p>
        </div>
        <div className="flex flex-wrap gap-2 sm:gap-4 w-full md:w-auto">
          <button 
            onClick={() => setActiveTab('logs')}
            className={`flex-1 md:flex-none px-3 sm:px-4 py-2 rounded-md font-medium text-xs sm:text-sm transition-colors ${activeTab === 'logs' ? 'bg-[#003366] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            Log Absensi
          </button>
          <button 
             onClick={() => setActiveTab('employees')}
             className={`flex-1 md:flex-none px-3 sm:px-4 py-2 rounded-md font-medium text-xs sm:text-sm transition-colors ${activeTab === 'employees' ? 'bg-[#003366] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            Data Karyawan
          </button>
          
          {userRole === 'ADMIN' && (
            <button 
              onClick={() => setActiveTab('sessions')}
              className={`flex-1 md:flex-none px-3 sm:px-4 py-2 rounded-md font-medium text-xs sm:text-sm transition-colors ${activeTab === 'sessions' ? 'bg-[#003366] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
            >
              Riwayat Login
            </button>
          )}

          <button 
             onClick={() => setActiveTab('maintenance')}
             className={`flex-1 md:flex-none px-3 sm:px-4 py-2 rounded-md font-medium text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 ${activeTab === 'maintenance' ? 'bg-amber-600 text-white' : 'bg-amber-50 text-amber-700 hover:bg-amber-100'}`}
          >
            <AlertTriangle className="w-4 h-4" />
            <span className="hidden sm:inline">Maintenance</span>
            <span className="inline sm:hidden">Maint</span>
          </button>
        </div>
      </div>

      {activeTab === 'logs' && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
          <div className="flex flex-col sm:flex-row flex-wrap gap-3 items-stretch sm:items-center justify-end">
            <div className="flex items-center gap-2 bg-gray-50 px-3 py-2 rounded-md border border-gray-200">
              <Calendar className="w-4 h-4 text-gray-400" />
              <input 
                type="date" 
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-transparent border-none outline-none text-sm font-medium text-gray-700 w-full"
              />
            </div>
            <button 
              onClick={handleExportCSV}
              className="flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md font-medium text-sm transition-colors"
            >
              <Download className="w-4 h-4" /> Export CSV
            </button>
            {isToday && (
              <button 
                onClick={clearTodayLogs}
                className="flex items-center justify-center gap-2 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 px-4 py-2 rounded-md font-medium text-sm transition-colors"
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
              className="text-sm border border-gray-300 rounded-md py-1.5 focus:ring-blue-500 focus:border-blue-500 bg-white"
            >
              {departments.map(dept => (
                <option key={dept} value={dept}>{dept}</option>
              ))}
            </select>
          </div>
          <div className="overflow-x-auto flex-1">
            <div className="inline-block min-w-full align-middle">
              <div className="overflow-y-auto h-[530px]">
                <table className="min-w-full text-left border-collapse whitespace-nowrap">
                  <thead className="bg-gray-50 sticky top-0 z-10">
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
                            <td className="py-3 px-4 border-b border-gray-50 text-sm">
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
                <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50">
                  <h3 className="font-semibold text-slate-800 flex items-center gap-2 whitespace-nowrap">
                    <Users className="w-4 h-4" /> Daftar Karyawan Aktif <span className="text-xs font-medium bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full ml-1">{filteredEmployeesList.length}</span>
                  </h3>
                  <div className="relative w-full sm:w-auto">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Search className="h-4 w-4 text-gray-400" />
                    </div>
                    <input
                      type="text"
                      className="block w-full sm:w-64 pl-9 pr-3 py-1.5 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                      placeholder="Cari nama, dept, atau QR..."
                      value={searchEmployeeQuery}
                      onChange={(e) => setSearchEmployeeQuery(e.target.value)}
                    />
                  </div>
                </div>
                <div className="overflow-x-auto flex-1">
                  <div className="inline-block min-w-full align-middle">
                    <div className="overflow-y-auto h-[530px]">
                      <table className="min-w-full text-left text-sm whitespace-nowrap">
                        <thead className="bg-white sticky top-0 border-b border-gray-100 z-10">
                          <tr className="text-gray-500 font-medium">
                            <th className="p-3">Nama Lengkap</th>
                            <th className="p-3">Departemen</th>
                            <th className="p-3">QR ID</th>
                            <th className="p-3 text-right">Aksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                          {filteredEmployeesList.map(emp => (
                            editingEmployeeId === emp.id ? (
                              <tr key={`edit-${emp.id}`} className="bg-blue-50/50 transition-colors">
                                <td className="p-2">
                                  <input type="text" className="w-full px-2 py-1 text-sm border border-blue-300 rounded focus:ring-1 focus:ring-blue-500 outline-none" value={editEmpName} onChange={e => setEditEmpName(e.target.value)} autoFocus />
                                </td>
                                <td className="p-2">
                                  <input type="text" className="w-full px-2 py-1 text-sm border border-blue-300 rounded focus:ring-1 focus:ring-blue-500 outline-none" value={editEmpDept} onChange={e => setEditEmpDept(e.target.value)} />
                                </td>
                                <td className="p-2">
                                  <input type="text" className="w-full px-2 py-1 font-mono text-xs border border-blue-300 rounded focus:ring-1 focus:ring-blue-500 outline-none" value={editEmpQR} onChange={e => setEditEmpQR(e.target.value)} />
                                </td>
                                <td className="p-2">
                                  <div className="flex justify-end items-center gap-1">
                                    <button onClick={handleSaveEdit} className="text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 p-2 rounded-md transition-colors" title="Simpan">
                                      <Save className="w-4 h-4" />
                                    </button>
                                    <button onClick={handleCancelEdit} className="text-gray-500 hover:text-gray-700 hover:bg-gray-100 p-2 rounded-md transition-colors" title="Batal">
                                      <X className="w-4 h-4" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ) : (
                            <tr key={emp.id} className="hover:bg-slate-50 transition-colors">
                              <td className="p-3 font-medium text-gray-800">{emp.name}</td>
                              <td className="p-3 text-gray-600">{emp.department}</td>
                              <td className="p-3 font-mono text-xs text-gray-500">{emp.qr_code}</td>
                              <td className="p-3">
                                <div className="flex justify-end items-center gap-1">
                                  <button 
                                    onClick={() => handleStartEdit(emp)}
                                    className="text-amber-500 hover:text-amber-700 hover:bg-amber-50 p-2 rounded-md transition-colors"
                                    title="Edit Karyawan"
                                  >
                                    <Edit2 className="w-4 h-4" />
                                  </button>
                                  <button 
                                    onClick={() => setSelectedQR(emp)}
                                    className="text-blue-500 hover:text-blue-700 hover:bg-blue-50 p-2 rounded-md transition-colors"
                                    title="Lihat/Cetak QR"
                                  >
                                    <QrIcon className="w-4 h-4" />
                                  </button>
                                  <button 
                                    onClick={() => deleteEmployee(emp.id)}
                                    className="text-red-500 hover:text-red-700 hover:bg-red-50 p-2 rounded-md transition-colors"
                                    title="Hapus Karyawan"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                            )
                          ))}
                          {filteredEmployeesList.length === 0 && (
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
              <div className="inline-block min-w-full align-middle">
                <table className="min-w-full text-left border-collapse whitespace-nowrap">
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
        </div>
      )}

      {activeTab === 'sessions' && userRole === 'ADMIN' && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
          <div className="flex justify-end">
            <button 
              onClick={clearLoginHistory}
              className="flex items-center justify-center gap-2 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 px-4 py-2 rounded-md font-medium text-sm transition-colors"
            >
              <Trash2 className="w-4 h-4" /> Bersihkan Riwayat
            </button>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col h-[600px]">
             <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-slate-50">
               <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                 <ShieldAlert className="w-4 h-4" /> Riwayat Login Sistem
               </h3>
               <span className="text-xs font-medium bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">{loginHistory.length} Sesi Terakhir</span>
             </div>
             
             <div className="overflow-x-auto flex-1">
               <div className="inline-block min-w-full align-middle">
                 <div className="overflow-y-auto h-[530px]">
                   <table className="min-w-full text-left border-collapse whitespace-nowrap">
                     <thead className="bg-gray-50 sticky top-0 z-10">
                       <tr className="text-sm text-gray-500">
                         <th className="py-3 px-4 font-medium border-b border-gray-100">Waktu Login</th>
                         <th className="py-3 px-4 font-medium border-b border-gray-100">Nama / Identitas</th>
                         <th className="py-3 px-4 font-medium border-b border-gray-100">Peran Akses</th>
                       </tr>
                     </thead>
                     <tbody className="divide-y divide-gray-50">
                       {loginHistory.length === 0 ? (
                         <tr>
                           <td colSpan={3} className="py-8 text-center text-gray-400 text-sm italic">Belum ada riwayat login</td>
                         </tr>
                       ) : (
                         loginHistory.map(session => (
                           <tr key={session.id} className="hover:bg-slate-50 transition-colors">
                             <td className="py-3 px-4 text-sm text-gray-600">
                               {new Date(session.timestamp).toLocaleString('id-ID', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute:'2-digit', second:'2-digit' })}
                             </td>
                             <td className="py-3 px-4 font-medium text-gray-800">
                               {session.name}
                             </td>
                             <td className="py-3 px-4">
                               <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-bold uppercase tracking-widest ${
                                 session.role === 'ADMIN' ? 'bg-[#003366]/10 text-[#003366]' : 
                                 session.role === 'SECURITY' ? 'bg-amber-100 text-amber-700' : 
                                 'bg-emerald-100 text-emerald-700'
                               }`}>
                                 {session.role}
                               </span>
                             </td>
                           </tr>
                         ))
                       )}
                     </tbody>
                   </table>
                 </div>
               </div>
             </div>
          </div>
        </div>
      )}

      {/* Print QR Modal */}
      {selectedQR && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 print:bg-white print:items-start print:justify-start">
          <div className="bg-white p-6 rounded-2xl shadow-xl w-full max-w-sm relative print:shadow-none print:p-0 print:border-none">
            {/* Close Button - Hidden on Print */}
            <button 
              onClick={() => setSelectedQR(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 p-1 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors print:hidden"
            >
              <X className="w-5 h-5" />
            </button>
            
            <div className="text-center mb-6 print:hidden">
              <h2 className="text-lg font-bold text-gray-800">Cetak ID Card & QR</h2>
              <p className="text-sm text-gray-500">Preview kartu identitas karyawan</p>
            </div>

            {/* ID Card Wrapper - This is what prints */}
            <div className="border-2 border-gray-200 rounded-xl overflow-hidden relative print:border-4 print:border-black print:m-8 w-[300px] mx-auto bg-white">
              <div className="h-4 w-full bg-[#003366]"></div>
              <div className="p-6 flex flex-col items-center">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-3">
                  <User className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="text-xl font-bold text-gray-800 text-center leading-tight">{selectedQR.name}</h3>
                <p className="text-sm font-medium text-gray-500 mb-6">{selectedQR.department}</p>
                
                <div className="bg-white p-2 rounded-lg shadow-sm border border-gray-100 mb-2">
                  <img 
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(selectedQR.qr_code)}`} 
                    alt={`QR Code for ${selectedQR.name}`} 
                    className="w-40 h-40 object-contain"
                  />
                </div>
                <p className="text-xs font-mono tracking-widest text-gray-400">{selectedQR.qr_code}</p>
              </div>
              <div className="h-2 w-full bg-[#FFD700]"></div>
            </div>

            {/* Print Action - Hidden on Print */}
            <div className="mt-8 flex justify-end gap-3 print:hidden">
              <button 
                onClick={() => setSelectedQR(null)}
                className="px-4 py-2 font-medium text-gray-600 hover:bg-gray-100 rounded-md transition-colors"
              >
                Batal
              </button>
              <button 
                onClick={() => window.print()}
                className="bg-[#003366] hover:bg-blue-900 text-white px-5 py-2 rounded-md font-medium flex items-center gap-2 transition-colors"
              >
                <Printer className="w-4 h-4" /> Cetak Kartu
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
