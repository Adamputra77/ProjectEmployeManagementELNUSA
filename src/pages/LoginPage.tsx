import React, { useState } from 'react';
import { ShieldCheck, Lock } from 'lucide-react';
import { useAppContext } from '../context/AppContext';

export default function LoginPage() {
  const { login } = useAppContext();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!login(password)) {
      setError('Password salah. Silakan coba lagi.');
    }
  };

  return (
    <div className="h-screen bg-slate-100 flex flex-col items-center justify-center font-sans">
      <div className="bg-white p-10 rounded-xl shadow-lg border border-slate-200 max-w-md w-full mx-auto relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-2 bg-[#003366]"></div>
        
        <div className="flex flex-col items-center justify-center mb-8">
          <div className="h-16 w-16 bg-[#003366] rounded-full flex items-center justify-center mb-4 border-4 border-[#FFD700] shadow-md">
            <ShieldCheck className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight uppercase text-slate-800">Elnusa Access</h1>
          <p className="text-xs text-slate-400 uppercase tracking-widest mt-1">Sistem Akses Terpadu</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="block text-sm font-bold text-slate-600 uppercase tracking-widest mb-2">Kode Akses / PIN</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <Lock className="h-5 w-5 text-slate-400" />
              </div>
              <input
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError('');
                }}
                autoFocus
                className={`w-full pl-12 pr-4 py-4 bg-slate-50 border-2 rounded-lg text-lg font-mono placeholder-slate-300 focus:outline-none transition-colors ${
                  error ? 'border-rose-500 focus:border-rose-600' : 'border-slate-200 focus:border-[#003366]'
                }`}
                placeholder="••••••"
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
            Hak akses dipegang penuh oleh Administrator & Security
          </p>
        </div>
      </div>
    </div>
  );
}
