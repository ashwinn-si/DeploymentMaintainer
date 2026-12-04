import { useNavigate } from 'react-router-dom';
import { Logo } from '../components/ui/Logo.jsx';
import { Button } from '../components/ui/Button.jsx';

export function NotFound() {
  const navigate = useNavigate();
  return (
    <div className="flex min-h-dvh items-center justify-center bg-[var(--bg)] px-4 py-10">
      <div className="card w-full max-w-[400px] rounded-lg p-8 text-center">
        <Logo className="mx-auto mb-4 h-10 w-10" />
        <h1 className="mb-2 text-xl font-semibold tracking-tight text-[var(--text)]">Page not found</h1>
        <p className="mb-6 text-sm text-[var(--text-muted)]">The page you&apos;re looking for doesn&apos;t exist.</p>
        <Button className="w-full" onClick={() => navigate('/dashboard')}>
          Back to Servers
        </Button>
      </div>
    </div>
  );
}
