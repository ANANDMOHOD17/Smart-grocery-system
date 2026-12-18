import React, { useEffect, useState } from 'react';
import { Store, Lock, User as UserIcon, ShieldCheck, UserCheck, AlertCircle, Loader2, Server } from 'lucide-react';
import { api, setAuthToken } from '../services/api';
import { User } from '../types';

interface LoginViewProps {
  onLoginSuccess: (user: User) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [serverStatus, setServerStatus] = useState<{ online: boolean; engine?: string } | null>(null);

  useEffect(() => {
    api
      .getHealth()
      .then((res) => setServerStatus({ online: res?.status === 'online', engine: res?.engine }))
      .catch(() => setServerStatus({ online: false }));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.login(username.trim(), password);
      setAuthToken(res.token);
      onLoginSuccess(res.user);
    } catch (err: any) {
      setError(err.message || 'Unable to sign in. Check credentials and server status.');
    } finally {
      setLoading(false);
    }
  };

  const quickFill = (role: 'Admin' | 'Staff') => {
    if (role === 'Admin') {
      setUsername('admin');
      setPassword('admin123');
    } else {
      setUsername('staff');
      setPassword('staff123');
    }
    setError('');
  };

  return (
    <div className="min-h-screen bg-[#0F172A] flex flex-col justify-center items-center p-4 sm:p-6">
      <div className="w-full max-w-md space-y-6">
        {/* Store Identity */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-xl bg-[#15803D] text-white flex items-center justify-center mx-auto shadow-lg border border-emerald-400/30">
            <Store className="w-7 h-7" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            ADITYA PROVISIONS
          </h1>
          <p className="text-sm text-slate-300">
            Aditya Provisions – Store Management System
          </p>
        </div>

        {/* Sign-in Card */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xl p-6 sm:p-7 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-[#0F172A]">Store Sign In</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Sign in with your store operator credentials
            </p>
          </div>

          {serverStatus && !serverStatus.online && (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <Server className="w-4 h-4 flex-shrink-0" />
                <span>Backend API Server Not Connected</span>
              </p>
              <p>
                Aditya Provisions requires the Express + SQL backend (<code>npm run server</code> locally, or <code>VITE_API_URL</code> configured for live hosting).
              </p>
            </div>
          )}

          {serverStatus?.online && (
            <div className="px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-[#15803D] text-xs font-semibold flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#15803D]" />
              <span>Database Connected ({serverStatus.engine?.toUpperCase() || 'SQL'})</span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-red-50 border border-red-200 text-[#B12704] text-sm font-medium flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-username" className="block text-sm font-semibold text-slate-800 mb-1.5">
                Username or Email
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-username"
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username"
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:bg-white focus:border-[#15803D]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-semibold text-slate-800 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:bg-white focus:border-[#15803D]"
                />
              </div>
            </div>

            <button
              id="btn-login-submit"
              type="submit"
              disabled={loading}
              className="w-full min-h-[46px] px-5 py-2.5 bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white font-semibold rounded-lg text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{loading ? 'Signing in...' : 'Sign in to Aditya Provisions'}</span>
            </button>
          </form>

          {/* Role Quick Fill */}
          <div className="pt-4 border-t border-slate-200 space-y-2">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Quick Fill Store Accounts
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => quickFill('Admin')}
                className="min-h-[44px] px-3 py-2 rounded-lg border border-slate-200 hover:border-[#15803D] hover:bg-emerald-50/50 text-left flex items-center gap-2 transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 text-[#15803D] flex-shrink-0" />
                <div>
                  <p className="text-xs font-bold text-slate-900">Admin</p>
                  <p className="text-[11px] text-slate-500 font-mono">admin / admin123</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => quickFill('Staff')}
                className="min-h-[44px] px-3 py-2 rounded-lg border border-slate-200 hover:border-amber-500 hover:bg-amber-50/50 text-left flex items-center gap-2 transition-colors cursor-pointer"
              >
                <UserCheck className="w-4 h-4 text-amber-600 flex-shrink-0" />
                <div>
                  <p className="text-xs font-bold text-slate-900">Staff</p>
                  <p className="text-[11px] text-slate-500 font-mono">staff / staff123</p>
                </div>
              </button>
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-slate-400">
          India (INR ₹) • Asia/Kolkata • DD-MM-YYYY
        </p>
      </div>
    </div>
  );
};
