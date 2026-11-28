import React from 'react';
import { Zap, Tv2, Gamepad2, Palette, Headphones, ArrowRight, Users, Wifi, Play, Star, Shield, Globe, ChevronRight } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';

const FEATURES = [
  {
    Icon: Tv2,
    color: 'text-cyan-400',
    bg: 'bg-cyan-500/10 border-cyan-500/25',
    glow: 'shadow-cyan-500/20',
    title: 'Watch Together',
    desc: 'Synchronized video playback with zero drift. YouTube, local files, and direct video streams.',
  },
  {
    Icon: Gamepad2,
    color: 'text-[#e8b84b]',
    bg: 'bg-[#e8b84b]/10 border-[#e8b84b]/25',
    glow: 'shadow-[#e8b84b]/20',
    title: 'Retro Arcade',
    desc: 'Real-time multiplayer Pong and arcade games with 8-bit sound and CRT scanline vibes.',
  },
  {
    Icon: Palette,
    color: 'text-purple-400',
    bg: 'bg-purple-500/10 border-purple-500/25',
    glow: 'shadow-purple-500/20',
    title: 'Live Canvas',
    desc: 'Collaborative whiteboard. Sketch diagrams, doodle with neon colors, or play pictionary.',
  },
  {
    Icon: Headphones,
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10 border-emerald-500/25',
    glow: 'shadow-emerald-500/20',
    title: 'Voice & Video',
    desc: 'WebRTC video grid, screen sharing, and automatic speaking detection with glow rings.',
  },
];

const HOW_IT_WORKS = [
  { step: '01', title: 'Create a Room', desc: 'Give it a name, pick an activity, choose public or private. Takes five seconds.' },
  { step: '02', title: 'Share the Code', desc: 'Send the room code or link to anyone. No account required to join.' },
  { step: '03', title: 'Hang Out', desc: 'Watch videos in sync, play games, draw, or just talk. All in real time.' },
];

const STATS = [
  { value: '10K+', label: 'Active Rooms' },
  { value: '50K+', label: 'Users Worldwide' },
  { value: '< 50ms', label: 'Avg Latency' },
  { value: '99.9%', label: 'Uptime' },
];

export const WelcomePage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#0b0b0f] text-slate-100 flex flex-col font-sans selection:bg-[#e8b84b] selection:text-[#0b0b0f] overflow-x-hidden">

      {/* ── Navigation ───────────────────────────────────────────────── */}
      <header className="border-b border-white/[0.08] bg-[#0b0b0f]/95 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-[#e8b84b] text-[#0b0b0f] flex items-center justify-center shadow-lg shadow-[#e8b84b]/25">
              <Zap className="h-5 w-5 fill-current" />
            </div>
            <span className="text-xl font-black tracking-wider text-white font-display">ZONIC</span>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm font-display font-semibold text-[#9e9ca8]">
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-white transition-colors">How it works</a>
          </nav>
          <div className="flex items-center gap-3">
            <Link to="/login" className="px-4 py-2 text-sm font-bold text-[#9e9ca8] hover:text-white transition-colors font-display">
              Sign In
            </Link>
            <Link
              to="/register"
              className="px-5 py-2 rounded-xl bg-[#e8b84b] text-[#0b0b0f] text-sm font-black font-display hover:bg-[#f2c96b] active:scale-[0.97] transition-all shadow-lg shadow-[#e8b84b]/20"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">

        {/* ── Hero ─────────────────────────────────────────────────────── */}
        <section className="relative overflow-hidden">
          {/* Background gradients */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-[-20%] left-[10%] w-[600px] h-[600px] bg-violet-900/30 rounded-full blur-[120px]" />
            <div className="absolute top-[10%] right-[5%] w-[400px] h-[400px] bg-[#e8b84b]/8 rounded-full blur-[100px]" />
            <div className="absolute bottom-0 left-1/2 w-[800px] h-[300px] -translate-x-1/2 bg-violet-800/20 rounded-full blur-[80px]" />
          </div>

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-20 text-center">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#1f084a] border border-white/[0.08] text-xs font-display font-bold text-[#9e9ca8] mb-8 shadow-lg">
              <div className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <Wifi className="h-3 w-3 text-[#e8b84b]" />
              Real-Time Virtual Rooms Platform · Beta
            </div>

            {/* Headline */}
            <h1 className="text-5xl sm:text-7xl lg:text-8xl font-black tracking-tight font-display text-white uppercase leading-[0.9] mb-8">
              VIRTUAL ROOMS.
              <br />
              <span className="text-[#e8b84b] relative">
                REAL CONNECTIONS.
                <span className="absolute -bottom-2 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#e8b84b]/60 to-transparent rounded-full" />
              </span>
            </h1>

            <p className="text-base sm:text-xl text-[#9e9ca8] max-w-2xl mx-auto leading-relaxed mb-12">
              Watch movies in perfect sync, battle in retro arcade, sketch on a live canvas, or just hang out with voice and video — all inside a cozy virtual room.
            </p>

            {/* CTAs */}
            <div className="flex flex-wrap items-center justify-center gap-4 mb-20">
              <button
                onClick={() => navigate('/register')}
                className="inline-flex items-center gap-2.5 px-8 py-4 rounded-2xl bg-[#e8b84b] text-[#0b0b0f] font-black font-display text-base hover:bg-[#f2c96b] active:scale-[0.98] transition-all shadow-2xl shadow-[#e8b84b]/25 group"
              >
                Start for Free
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-0.5" />
              </button>
              <button
                onClick={() => navigate('/discover')}
                className="inline-flex items-center gap-2.5 px-8 py-4 rounded-2xl bg-white/5 border border-white/[0.08] text-white font-bold font-display text-base hover:bg-white/10 hover:border-violet-500/60 transition-all backdrop-blur-sm"
              >
                <Users className="h-5 w-5 text-[#e8b84b]" />
                Browse Live Rooms
              </button>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 max-w-2xl mx-auto">
              {STATS.map(({ value, label }) => (
                <div key={label} className="text-center">
                  <div className="text-2xl sm:text-3xl font-black text-white font-display">{value}</div>
                  <div className="text-xs text-[#9e9ca8] mt-1 font-display">{label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Features ─────────────────────────────────────────────────── */}
        <section id="features" className="py-24 relative">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-14">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-violet-900/40 border border-white/[0.08] text-xs font-display font-bold text-[#9e9ca8] mb-4">
                <Star className="h-3 w-3 text-[#e8b84b]" /> What you can do
              </div>
              <h2 className="text-3xl sm:text-4xl font-black text-white font-display uppercase tracking-wide">
                Everything your crew needs
              </h2>
              <p className="text-sm text-[#9e9ca8] mt-3 max-w-xl mx-auto">
                All the activities you love, together in one room. No tabs, no juggling apps.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {FEATURES.map(({ Icon, color, bg, glow, title, desc }) => (
                <div
                  key={title}
                  className={`group p-6 rounded-3xl bg-[#121218] border hover:shadow-2xl ${glow} transition-all duration-300 hover:-translate-y-1 ${bg.replace('bg-', 'hover:').split(' ')[0].replace('hover:', 'hover:border-').split('/')[0]}/60`}
                  style={{ border: '1px solid rgba(109,40,217,0.25)' }}
                >
                  <div className={`h-13 w-13 rounded-2xl border flex items-center justify-center mb-5 ${bg} ${color} shadow-lg`}
                    style={{ height: '52px', width: '52px' }}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-base font-bold text-white font-display mb-2">{title}</h3>
                  <p className="text-xs text-[#9e9ca8] leading-relaxed">{desc}</p>
                  <div className={`mt-4 flex items-center gap-1 text-xs font-display font-bold ${color} opacity-0 group-hover:opacity-100 transition-opacity`}>
                    Learn more <ChevronRight className="h-3 w-3" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── How it works ──────────────────────────────────────────────── */}
        <section id="how-it-works" className="py-24 bg-[#0f0325]/60 border-y border-white/[0.08]">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#1f084a] border border-white/[0.08] text-xs font-display font-bold text-[#9e9ca8] mb-4">
                <Play className="h-3 w-3 text-[#e8b84b]" /> Dead simple
              </div>
              <h2 className="text-3xl sm:text-4xl font-black text-white font-display uppercase tracking-wide">
                Up and running in seconds
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {HOW_IT_WORKS.map(({ step, title, desc }) => (
                <div key={step} className="relative text-center">
                  <div className="inline-flex h-16 w-16 rounded-2xl bg-[#1f084a] border border-white/[0.08] items-center justify-center mb-5 shadow-xl">
                    <span className="text-2xl font-black text-[#e8b84b] font-display">{step}</span>
                  </div>
                  <h3 className="text-base font-bold text-white font-display mb-2">{title}</h3>
                  <p className="text-sm text-[#9e9ca8] leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>

            <div className="mt-16 text-center">
              <button
                onClick={() => navigate('/register')}
                className="inline-flex items-center gap-2.5 px-10 py-4 rounded-2xl bg-[#e8b84b] text-[#0b0b0f] font-black font-display text-base hover:bg-[#f2c96b] active:scale-[0.98] transition-all shadow-2xl shadow-[#e8b84b]/20 group"
              >
                Create Your First Room
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>
        </section>

        {/* ── Trust row ─────────────────────────────────────────────────── */}
        <section className="py-16">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              {[
                { Icon: Shield, title: 'Private by Default', desc: 'Rooms are private unless you choose to make them public. Your space, your rules.' },
                { Icon: Globe, title: 'Cross-Platform', desc: 'Works in any modern browser. No downloads, no plugins, no BS.' },
                { Icon: Zap, title: 'Real-Time Everything', desc: 'Video sync, drawing strokes, chat, game state — all instant via WebSockets.' },
              ].map(({ Icon, title, desc }) => (
                <div key={title} className="flex gap-4 p-5 rounded-2xl bg-[#121218]/60 border border-white/[0.08]">
                  <div className="h-9 w-9 rounded-xl bg-[#e8b84b]/10 border border-[#e8b84b]/20 flex items-center justify-center flex-shrink-0">
                    <Icon className="h-4.5 w-4.5 text-[#e8b84b]" style={{ height: '18px', width: '18px' }} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white font-display mb-1">{title}</h3>
                    <p className="text-xs text-[#9e9ca8] leading-relaxed">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

      </main>

      {/* ── Footer ───────────────────────────────────────────────────── */}
      <footer className="border-t border-white/[0.08] py-10 bg-[#0f0325]/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-[#e8b84b] text-[#0b0b0f] flex items-center justify-center">
              <Zap className="h-4 w-4 fill-current" />
            </div>
            <span className="font-black text-white font-display text-lg">ZONIC</span>
          </div>
          <p className="text-xs text-violet-500 font-display">
            © 2026 Zonic. Virtual hangout for the internet generation.
          </p>
          <div className="flex items-center gap-4 text-xs text-violet-500 font-display">
            <Link to="/register" className="hover:text-[#9e9ca8] transition-colors">Sign Up</Link>
            <Link to="/login" className="hover:text-[#9e9ca8] transition-colors">Sign In</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
