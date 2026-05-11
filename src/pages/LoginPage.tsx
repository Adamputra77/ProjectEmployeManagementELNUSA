import React, { useState } from 'react';
import { ShieldCheck, Lock, User, IdCard, Moon, Sun } from 'lucide-react';
import { useAppContext } from '../context/AppContext';

export default function LoginPage() {
  const { login, darkMode, toggleDarkMode } = useAppContext();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'PETUGAS' | 'KARYAWAN'>('PETUGAS');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeTab === 'PETUGAS') {
      if (!login(password)) {
        setError('Password salah. Silakan coba lagi.');
      }
    } else {
      if (!login(password, true)) {
        setError('ID atau QR Code karyawan tidak ditemukan.');
      }
    }
  };

  return (
    <div className="h-screen bg-slate-100 flex flex-col items-center justify-center font-sans relative">
      <button 
        type="button"
        onClick={toggleDarkMode} 
        className="absolute top-4 right-4 bg-white hover:bg-slate-50 border border-slate-200 p-3 text-slate-500 hover:text-slate-700 rounded-full shadow-sm transition-all flex items-center justify-center z-[100]" 
        title="Toggle Night Mode"
      >
        {darkMode ? <Sun className="w-5 h-5 no-invert" /> : <Moon className="w-5 h-5 text-slate-800" />}
      </button>

      <div className="bg-white rounded-xl shadow-lg border border-slate-200 max-w-md w-full mx-auto relative overflow-hidden flex flex-col z-20">
        <div className="absolute top-0 left-0 w-full h-2 bg-[#003366]"></div>
        
        <div className="flex bg-slate-50 border-b border-slate-200 mt-2">
          <button 
            className={`flex-1 py-4 text-sm font-bold tracking-widest uppercase transition-colors ${activeTab === 'PETUGAS' ? 'bg-white text-[#003366] border-b-2 border-[#003366]' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100'}`}
            onClick={() => { setActiveTab('PETUGAS'); setError(''); setPassword(''); }}
          >
            Petugas
          </button>
          <button 
            className={`flex-1 py-4 text-sm font-bold tracking-widest uppercase transition-colors ${activeTab === 'KARYAWAN' ? 'bg-white text-[#003366] border-b-2 border-[#003366]' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100'}`}
            onClick={() => { setActiveTab('KARYAWAN'); setError(''); setPassword(''); }}
          >
            Karyawan
          </button>
        </div>

        <div className="p-10">
          <div className="flex flex-col items-center justify-center mb-8">
            <div className="h-16 w-16 bg-[#003366] rounded-full flex items-center justify-center mb-4 border-4 border-[#FFD700] shadow-md">
              {activeTab === 'PETUGAS' ? <ShieldCheck className="w-8 h-8 text-white" /> : <User className="w-8 h-8 text-white" />}
            </div>
            <h1 className="text-2xl font-bold tracking-tight uppercase text-slate-800 text-center leading-tight">Warehouse ELNUSA BSD</h1>
            <p className="text-xs text-slate-400 uppercase tracking-widest mt-1">Sistem Akses Terpadu</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label className="block text-sm font-bold text-slate-600 uppercase tracking-widest mb-2">
                {activeTab === 'PETUGAS' ? 'Kode Akses / PIN' : 'ID atau QR Code'}
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  {activeTab === 'PETUGAS' ? <Lock className="h-5 w-5 text-slate-400" /> : <IdCard className="h-5 w-5 text-slate-400" />}
                </div>
                <input
                  type={activeTab === 'PETUGAS' ? "password" : "text"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError('');
                  }}
                  autoFocus
                  className={`w-full pl-12 pr-4 py-4 bg-slate-50 border-2 rounded-lg text-lg font-mono placeholder-slate-300 focus:outline-none transition-colors ${
                    error ? 'border-rose-500 focus:border-rose-600' : 'border-slate-200 focus:border-[#003366]'
                  }`}
                  placeholder={activeTab === 'PETUGAS' ? "••••••" : "Masukkan ID Karyawan"}
                />
              </div>
              {error && <p className="text-rose-500 text-sm font-medium mt-2">{error}</p>}
            </div>

            <button 
              type="submit" 
              className="w-full bg-[#003366] hover:bg-[#002244] text-white font-bold uppercase tracking-widest py-4 rounded-lg shadow-md transition-colors border-b-4 border-blue-900 active:border-b-0 active:translate-y-1"
            >
              Masuk Sistem
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-slate-100 text-center flex flex-col gap-1">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest italic">
              {activeTab === 'PETUGAS' ? 'Hak akses dipegang penuh oleh Administrator & Security' : 'Gunakan ID atau QR Code untuk melihat kode akses Anda'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
