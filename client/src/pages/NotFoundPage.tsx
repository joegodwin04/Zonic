// NotFoundPage — 404
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Zap } from 'lucide-react';

export function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-center px-4">
      <div className="h-20 w-20 rounded-3xl bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center mb-6 shadow-2xl shadow-violet-500/20">
        <Zap className="h-10 w-10 text-white" />
      </div>
      <h1 className="text-5xl font-black text-slate-200">404</h1>
      <p className="text-xl font-semibold text-slate-400 mt-2">Page not found</p>
      <p className="text-slate-500 mt-2 max-w-xs text-sm">
        This room or page doesn't exist, or the link has expired.
      </p>
      <Button variant="primary" size="lg" className="mt-8" onClick={() => navigate('/')}>
        Back to Home
      </Button>
    </div>
  );
}
