import React, { useState, useEffect, useRef } from 'react';
import { useAppContext } from '../context/AppContext';
import { Employee } from '../types';
import { Camera, ScanLine, AlertTriangle } from 'lucide-react';
import { Html5QrcodeScanner } from 'html5-qrcode';

interface ScanResult {
  success: boolean;
  message: string;
  employee?: Employee;
  type?: 'IN' | 'OUT';
}

export default function ScanPage() {
  const { stats, processScan, todayLogs, employees, maintenanceMode } = useAppContext();
  const [inputValue, setInputValue] = useState('');
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultClearTimeout = useRef<NodeJS.Timeout>();

  if (maintenanceMode) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-6 mt-16">
        <AlertTriangle className="w-24 h-24 text-amber-500 mb-6" />
        <h2 className="text-3xl font-bold text-slate-800 mb-2">Sistem Sedang Dalam Perbaikan</h2>
        <p className="text-lg text-slate-600 max-w-lg">
          Scanner saat ini sedang dinonaktifkan sementara untuk pemeliharaan sistem.
          Silakan hubungi Administrator jika ini berlangsung lebih lama dari yang diharapkan.
        </p>
      </div>
    );
  }

  // Keep input focused constantly for hardware scanner
  useEffect(() => {
    const handleGlobalClick = () => {
      if (!isCameraActive && inputRef.current) {
        inputRef.current.focus();
      }
    };
    
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (!isCameraActive && inputRef.current && document.activeElement !== inputRef.current) {
        inputRef.current.focus();
      }
    };

    window.addEventListener('click', handleGlobalClick);
    window.addEventListener('keydown', handleGlobalKeyDown);
    
    return () => {
      window.removeEventListener('click', handleGlobalClick);
      window.removeEventListener('keydown', handleGlobalKeyDown);
    };
  }, [isCameraActive]);

  useEffect(() => {
    if (!isCameraActive && inputRef.current) {
       inputRef.current.focus();
    }
  }, [isCameraActive]);

  const handleScan = async (qrCode: string) => {
    // Only process if not currently showing a success result to prevent rapid double-scans
    if (scanResult?.success) return;
    
    try {
      const result = await processScan(qrCode);
      setScanResult(result);
      if (isCameraActive) {
        // Small vibration hack for mobile feedback
        if (navigator.vibrate) navigator.vibrate(200);
      }

      // Auto clear notification after 3 seconds
      if (resultClearTimeout.current) clearTimeout(resultClearTimeout.current);
      resultClearTimeout.current = setTimeout(() => {
        setScanResult(null);
      }, 3000);
    } catch (e) {
      console.warn("Scan error", e);
    }
  };

  const handleManualSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputValue.trim()) return;

    handleScan(inputValue.trim());
    setInputValue('');
  };

  // Auto-submit after typing stops for 200ms (to support physical scanners that don't send Enter)
  useEffect(() => {
    if (!isCameraActive && inputValue.length > 0) {
      const timeout = setTimeout(() => {
        handleManualSubmit();
      }, 200);
      return () => clearTimeout(timeout);
    }
  }, [inputValue, isCameraActive]);

  const handleScanRef = useRef(handleScan);
  useEffect(() => {
    handleScanRef.current = handleScan;
  }, [handleScan]);

  // Camera Scanner Setup
  useEffect(() => {
    let scanner: Html5QrcodeScanner | null = null;
    
    if (isCameraActive) {
      scanner = new Html5QrcodeScanner(
        "reader",
        { fps: 10, qrbox: { width: 250, height: 250 }, rememberLastUsedCamera: true },
        /* verbose= */ false
      );
      scanner.render(
        (decodedText) => {
          handleScanRef.current(decodedText);
          // Pause briefly to avoid rapid duplicate scans
          scanner?.pause(true);
          setTimeout(() => scanner?.resume(), 2000);
        },
        (error) => {
          // parse errors are normal (no qr code found)
        }
      );
    }

    return () => {
      if (scanner) {
        scanner.clear().catch(e => console.error("Failed to clear scanner", e));
      }
    };
  }, [isCameraActive]);


  return (
    <div className="flex-1 flex flex-col lg:flex-row w-full gap-6 overflow-hidden h-full"> 
      
      {/* Left Column: Scan Interface */}
      <div className="flex-[3] flex flex-col gap-6 h-full overflow-y-auto pr-2">
        {/* Scanner Card */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col items-center justify-center p-8 sm:p-12 relative overflow-hidden shrink-0">
          <div className="absolute top-0 left-0 w-1 h-full bg-blue-600"></div>
          
          <div className="mb-8 text-center">
            <h2 className="text-3xl sm:text-4xl font-black text-slate-800 mb-2">SILAHKAN SCAN NOMOR ANDA</h2>
            <p className="text-slate-500 uppercase tracking-widest text-sm">Arahkan Barcode/QR ke Pemindai</p>
          </div>

          {!isCameraActive ? (
            <form onSubmit={handleManualSubmit} className="w-full max-w-md relative mb-12">
              <input
                ref={inputRef}
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                className="w-full bg-slate-50 border-2 border-blue-500 rounded-lg p-6 text-center text-3xl font-mono focus:outline-none shadow-[0_0_20px_rgba(59,130,246,0.2)] placeholder-slate-300 transition-all"
                placeholder="Awaiting input..."
                autoFocus
                onBlur={() => {
                  if (!isCameraActive) {
                     setTimeout(() => inputRef.current?.focus(), 10);
                  }
                }}
              />
              <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 bg-blue-600 text-white px-4 py-1 text-[10px] sm:text-xs font-bold rounded-full whitespace-nowrap">
                AUTO-FOCUS ACTIVE
              </div>
            </form>
          ) : (
            <div className="w-full max-w-sm mx-auto mb-12 flex flex-col items-center">
              <div id="reader" className="w-full bg-black rounded-lg overflow-hidden border-4 border-gray-200"></div>
              <p className="text-sm text-center text-gray-500 mt-3 flex items-center justify-center gap-2">
                <ScanLine className="w-4 h-4" /> Arahkan QR Code ke kamera
              </p>
            </div>
          )}

          <div className="flex justify-center mb-6">
             <button 
               onClick={() => setIsCameraActive(!isCameraActive)}
               className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-6 py-2 rounded-full font-medium transition-colors border border-slate-300 text-sm"
               type="button"
             >
               <Camera className="w-4 h-4" />
               {isCameraActive ? 'Gunakan Scanner Fisik' : 'Gunakan Kamera HP'}
             </button>
          </div>

          {/* Notification Area */}
          <div className="w-full min-h-[140px] flex flex-col justify-end pb-4">
            {scanResult && (
              <div className={`w-full max-w-2xl mx-auto border rounded-xl p-6 flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-6 animate-pulse ${
                scanResult.success 
                  ? 'bg-emerald-50 border-emerald-200' 
                  : 'bg-rose-50 border-rose-200'
              }`}>
                {scanResult.success ? (
                  <>
                    <div className={`h-16 w-16 sm:h-20 sm:w-20 rounded-full border-4 overflow-hidden flex-shrink-0 ${
                      scanResult.type === 'IN' ? 'bg-emerald-600 border-emerald-200' : 'bg-amber-500 border-amber-200'
                    }`}>
                      <div className="w-full h-full flex justify-center items-center text-white text-xl font-bold">
                        {scanResult.employee?.name.charAt(0)}
                      </div>
                    </div>
                    <div className="flex-1 text-center sm:text-left flex flex-col justify-center">
                      <p className={`font-bold uppercase text-xs sm:text-sm tracking-wide ${
                        scanResult.type === 'IN' ? 'text-emerald-700' : 'text-amber-700'
                      }`}>Status: Scan {scanResult.type} Berhasil</p>
                      <h3 className={`text-2xl sm:text-3xl font-bold ${
                        scanResult.type === 'IN' ? 'text-emerald-900' : 'text-amber-900'
                      }`}>
                        {scanResult.type === 'IN' ? 'Selamat Datang' : 'Selamat Jalan'}, {scanResult.employee?.name}
                      </h3>
                      <p className={scanResult.type === 'IN' ? 'text-emerald-600 font-medium' : 'text-amber-700 font-medium'}>
                        Divisi: {scanResult.employee?.department} ({scanResult.employee?.qr_code})
                      </p>
                    </div>
                    <div className="flex gap-4 items-center justify-center sm:justify-end flex-wrap mt-4 sm:mt-0">
                      {scanResult.type === 'IN' && scanResult.employee?.qr_code && (
                        <div className="bg-white p-2 border border-emerald-200 rounded-md shadow-sm">
                          <img 
                            src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent(scanResult.employee.qr_code)}`} 
                            alt={`QR Code ${scanResult.employee.name}`}
                            className="w-[80px] h-[80px] sm:w-[100px] sm:h-[100px]"
                          />
                        </div>
                      )}
                      <div className="text-center sm:text-right">
                        <span className={`text-xs font-bold block uppercase ${scanResult.type === 'IN' ? 'text-emerald-700' : 'text-amber-700'}`}>Timestamp</span>
                        <span className={`text-xl font-mono font-bold ${scanResult.type === 'IN' ? 'text-emerald-900' : 'text-amber-900'}`}>
                          {new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="flex-1 text-center py-4">
                     <p className="text-2xl sm:text-3xl font-bold text-rose-700 uppercase tracking-wide">Error</p>
                     <p className="text-rose-600 mt-2 font-medium">{scanResult.message}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Summary Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 shrink-0 pb-6">
          <div className="bg-white p-6 border border-slate-200 rounded-xl shadow-sm">
            <p className="text-slate-500 text-sm font-bold uppercase tracking-wider mb-1">Total IN</p>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-black text-emerald-600">{stats.totalIn}</span>
              <span className="text-slate-400 text-sm font-medium uppercase italic leading-none">Scans today</span>
            </div>
          </div>
          <div className="bg-white p-6 border border-slate-200 rounded-xl shadow-sm">
            <p className="text-slate-500 text-sm font-bold uppercase tracking-wider mb-1">Total OUT</p>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-black text-rose-600">{stats.currentOut}</span>
              <span className="text-slate-400 text-sm font-medium uppercase italic leading-none">Today</span>
            </div>
          </div>
          <div className="bg-[#003366] p-6 rounded-xl shadow-lg border border-blue-900 relative">
            <div className="absolute top-2 right-2">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
              </span>
            </div>
            <p className="text-blue-200 text-sm font-bold uppercase tracking-wider mb-1">POB Aktual</p>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-black text-white italic">{stats.pob}</span>
              <span className="text-blue-300 text-sm font-medium uppercase italic leading-none">People on board</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Column: Live Activity Feed */}
      <div className="flex-[1.5] bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col h-full overflow-hidden shrink-0">
        <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50 rounded-t-xl shrink-0">
          <h3 className="font-bold text-slate-800 uppercase text-xs tracking-widest">Recent Activity Log</h3>
          <span className="text-[10px] font-bold bg-blue-100 text-blue-700 px-2 py-0.5 rounded">LIVE</span>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 bg-white/90 backdrop-blur-sm shadow-[0_4px_6px_-6px_rgba(0,0,0,0.1)]">
              <tr className="text-slate-400 uppercase text-[10px] font-bold">
                <th className="p-3">Employee</th>
                <th className="p-3 text-center">Status</th>
                <th className="p-3 text-right">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {todayLogs.slice().sort((a, b) => b.timestamp - a.timestamp).slice(0, 50).map((log, i) => {
                const emp = employees.find(e => e.id === log.employeeId);
                return (
                  <tr key={log.id} className={`hover:bg-slate-50 transition-colors ${i > 10 ? 'opacity-70' : ''}`}>
                    <td className="p-3">
                      <p className="font-bold text-slate-700 leading-tight">{emp?.name}</p>
                      <p className="text-[10px] text-slate-400 uppercase tracking-tight">{emp?.department}</p>
                    </td>
                    <td className="p-3 text-center">
                      <span className={`px-2 py-1 text-[10px] font-bold rounded-full ${
                        log.type === 'IN' 
                          ? 'bg-emerald-100 text-emerald-700' 
                          : 'bg-rose-100 text-rose-700'
                      }`}>
                        {log.type}
                      </span>
                    </td>
                    <td className="p-3 text-right font-mono text-slate-500">
                      {new Date(log.timestamp).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                    </td>
                  </tr>
                );
              })}
              {todayLogs.length === 0 && (
                <tr>
                  <td colSpan={3} className="p-8 text-center text-slate-400 italic text-xs">
                    No activity recorded today
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="p-4 bg-slate-50 border-t border-slate-100 text-center shrink-0">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest italic">Warehouse ELNUSA BSD Internal Security System v2.4</p>
        </div>
      </div>

    </div>
  );
}
