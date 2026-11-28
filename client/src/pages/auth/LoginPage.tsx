import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Zap, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ emailOrUsername: '', password: '' });
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const from = (location.state as { from?: string })?.from || '/';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(form.emailOrUsername, form.password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0b0f] flex items-center justify-center px-4">
      {/* Background gradient */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-[-20%] left-[20%] w-[500px] h-[500px] bg-violet-900/20 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[10%] w-[400px] h-[400px] bg-indigo-900/20 rounded-full blur-[100px]" />
      </div>

      <div className="relative w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <Link to="/welcome" className="inline-flex items-center gap-3 mb-4 group">
            <div className="h-12 w-12 rounded-2xl bg-[#e8b84b] text-[#0b0b0f] flex items-center justify-center shadow-xl shadow-[#e8b84b]/25 group-hover:shadow-[#e8b84b]/40 transition-all">
              <Zap className="h-7 w-7 fill-current" />
            </div>
            <span className="text-3xl font-black tracking-wider text-white font-display">ZONIC</span>
          </Link>
          <p className="text-[#9e9ca8] text-sm">Sign in to your account</p>
        </div>

        <div className="bg-[#121218] border border-white/[0.08] rounded-3xl p-8 shadow-2xl shadow-violet-950/60">
          {error && (
            <div className="mb-5 flex items-center gap-2.5 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/40 text-red-400 text-sm">
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-[#9e9ca8] mb-1.5 font-display uppercase tracking-wide">
                Email or Username
              </label>
              <input
                type="text"
                value={form.emailOrUsername}
                onChange={e => setForm(f => ({ ...f, emailOrUsername: e.target.value }))}
                placeholder="you@example.com or @username"
                required
                autoComplete="username"
                autoFocus
                className="w-full px-4 py-3 rounded-xl bg-[#0b0b0f] border border-white/[0.08] text-slate-100 placeholder-violet-500/60 text-sm focus:outline-none focus:border-[#e8b84b]/60 focus:ring-1 focus:ring-[#e8b84b]/20 transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#9e9ca8] mb-1.5 font-display uppercase tracking-wide">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  placeholder="••••••••"
                  required
                  autoComplete="current-password"
                  className="w-full px-4 py-3 pr-12 rounded-xl bg-[#0b0b0f] border border-white/[0.08] text-slate-100 placeholder-violet-500/60 text-sm focus:outline-none focus:border-[#e8b84b]/60 focus:ring-1 focus:ring-[#e8b84b]/20 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(s => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-violet-500 hover:text-[#9e9ca8] transition-colors"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-[#e8b84b] text-[#0b0b0f] font-black font-display text-sm tracking-wide hover:bg-[#f2c96b] active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-xl shadow-[#e8b84b]/20"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Signing in…
                </span>
              ) : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-[#9e9ca8]">
            Don't have an account?{' '}
            <Link to="/register" className="text-[#e8b84b] font-bold hover:text-[#f2c96b] transition-colors">
              Create one
            </Link>
          </div>
        </div>

        <div className="mt-6 text-center">
          <Link to="/welcome" className="text-violet-500 hover:text-[#9e9ca8] text-xs transition-colors">
            ← Back to welcome page
          </Link>
        </div>
      </div>
    </div>
  );
}
