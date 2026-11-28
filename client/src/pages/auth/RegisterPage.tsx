import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Zap, Eye, EyeOff, AlertCircle, Check } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

function PasswordStrength({ password }: { password: string }) {
  const checks = [
    { label: '8+ characters', ok: password.length >= 8 },
    { label: 'Uppercase', ok: /[A-Z]/.test(password) },
    { label: 'Number', ok: /\d/.test(password) },
  ];
  const score = checks.filter(c => c.ok).length;
  const colors = ['bg-red-500', 'bg-amber-500', 'bg-emerald-500'];
  const labels = ['Weak', 'Fair', 'Strong'];

  if (!password) return null;

  return (
    <div className="mt-2 space-y-1.5">
      <div className="flex gap-1.5">
        {[0, 1, 2].map(i => (
          <div key={i} className={`h-1 flex-1 rounded-full transition-colors ${i < score ? colors[score - 1] : 'bg-violet-900/60'}`} />
        ))}
      </div>
      <div className="flex items-center gap-3 flex-wrap">
        {checks.map(({ label, ok }) => (
          <span key={label} className={`flex items-center gap-1 text-[10px] font-display ${ok ? 'text-emerald-400' : 'text-violet-500'}`}>
            {ok && <Check className="h-2.5 w-2.5" />}
            {label}
          </span>
        ))}
        <span className={`ml-auto text-[10px] font-bold font-display ${colors[score - 1]?.replace('bg-', 'text-') || 'text-violet-500'}`}>
          {score > 0 ? labels[score - 1] : ''}
        </span>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', email: '', displayName: '', password: '', confirm: '' });
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirm) {
      setError('Passwords do not match');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    setLoading(true);
    try {
      await register(form.displayName || form.username, form.username, form.email, form.password);
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const passwordsMatch = form.confirm && form.password === form.confirm;
  const passwordsMismatch = form.confirm && form.password !== form.confirm;

  return (
    <div className="min-h-screen bg-[#0b0b0f] flex items-center justify-center px-4 py-10">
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
          <p className="text-[#9e9ca8] text-sm">Create your account and start hanging out</p>
        </div>

        <div className="bg-[#121218] border border-white/[0.08] rounded-3xl p-8 shadow-2xl shadow-violet-950/60">
          {error && (
            <div className="mb-5 flex items-center gap-2.5 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/40 text-red-400 text-sm">
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#9e9ca8] mb-1.5 font-display uppercase tracking-wide">Username *</label>
                <input
                  type="text"
                  value={form.username}
                  onChange={e => setForm(f => ({ ...f, username: e.target.value.toLowerCase().replace(/\s/g, '') }))}
                  placeholder="cooluser"
                  required
                  autoComplete="username"
                  className="w-full px-3.5 py-3 rounded-xl bg-[#0b0b0f] border border-white/[0.08] text-slate-100 placeholder-violet-500/60 text-sm focus:outline-none focus:border-[#e8b84b]/60 focus:ring-1 focus:ring-[#e8b84b]/20 transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#9e9ca8] mb-1.5 font-display uppercase tracking-wide">Display Name</label>
                <input
                  type="text"
                  value={form.displayName}
                  onChange={e => setForm(f => ({ ...f, displayName: e.target.value }))}
                  placeholder="Cool User"
                  autoComplete="name"
                  className="w-full px-3.5 py-3 rounded-xl bg-[#0b0b0f] border border-white/[0.08] text-slate-100 placeholder-violet-500/60 text-sm focus:outline-none focus:border-[#e8b84b]/60 focus:ring-1 focus:ring-[#e8b84b]/20 transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#9e9ca8] mb-1.5 font-display uppercase tracking-wide">Email *</label>
              <input
                type="email"
                value={form.email}
                onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                placeholder="you@example.com"
                required
                autoComplete="email"
                className="w-full px-4 py-3 rounded-xl bg-[#0b0b0f] border border-white/[0.08] text-slate-100 placeholder-violet-500/60 text-sm focus:outline-none focus:border-[#e8b84b]/60 focus:ring-1 focus:ring-[#e8b84b]/20 transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#9e9ca8] mb-1.5 font-display uppercase tracking-wide">Password *</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  placeholder="••••••••"
                  required
                  autoComplete="new-password"
                  className="w-full px-4 py-3 pr-12 rounded-xl bg-[#0b0b0f] border border-white/[0.08] text-slate-100 placeholder-violet-500/60 text-sm focus:outline-none focus:border-[#e8b84b]/60 focus:ring-1 focus:ring-[#e8b84b]/20 transition-all"
                />
                <button type="button" onClick={() => setShowPass(s => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-violet-500 hover:text-[#9e9ca8] transition-colors">
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <PasswordStrength password={form.password} />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#9e9ca8] mb-1.5 font-display uppercase tracking-wide">Confirm Password *</label>
              <div className="relative">
                <input
                  type={showConfirm ? 'text' : 'password'}
                  value={form.confirm}
                  onChange={e => setForm(f => ({ ...f, confirm: e.target.value }))}
                  placeholder="••••••••"
                  required
                  autoComplete="new-password"
                  className={`w-full px-4 py-3 pr-12 rounded-xl bg-[#0b0b0f] text-slate-100 placeholder-violet-500/60 text-sm focus:outline-none transition-all border ${passwordsMismatch ? 'border-red-500/60 focus:border-red-500 focus:ring-1 focus:ring-red-500/20' :
                    passwordsMatch ? 'border-emerald-500/60 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20' :
                      'border-white/[0.08] focus:border-[#e8b84b]/60 focus:ring-1 focus:ring-[#e8b84b]/20'
                    }`}
                />
                <button type="button" onClick={() => setShowConfirm(s => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-violet-500 hover:text-[#9e9ca8] transition-colors">
                  {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
                {passwordsMatch && <Check className="absolute right-9 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-400" />}
              </div>
              {passwordsMismatch && <p className="text-xs text-red-400 mt-1.5 font-display">Passwords don't match</p>}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-[#e8b84b] text-[#0b0b0f] font-black font-display text-sm tracking-wide hover:bg-[#f2c96b] active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-xl shadow-[#e8b84b]/20 mt-2"
            >
              {loading ? 'Creating account…' : 'Create Account'}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-[#9e9ca8]">
            Already have an account?{' '}
            <Link to="/login" className="text-[#e8b84b] font-bold hover:text-[#f2c96b] transition-colors">
              Sign in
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
