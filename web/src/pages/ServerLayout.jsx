import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ServerCrash } from 'lucide-react';
import { serversApi, ApiError } from '../api.js';
import { ServerProvider, useServer } from '../context/ServerContext.jsx';
import { useActiveDeployments } from '../hooks/useActiveDeployments.js';
import { AppShell } from '../components/layout/AppShell.jsx';
import { Logo } from '../components/ui/Logo.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Loader } from '../components/ui/Loader.jsx';

function DeployToastBody({ label, deployment, href }) {
  return (
    <span className="flex items-center gap-2">
      <span>
        {label} · {deployment.appName}
      </span>
      <Link to={href} className="font-semibold text-[var(--accent)] hover:underline">
        View log
      </Link>
    </span>
  );
}

// Everything under /s/:serverId. Active deployments are polled for this server only
// and drive the sidebar dot and the finished-deploy toasts.
function ServerShell() {
  const { server, serverPath } = useServer();

  const handleFinished = useCallback(
    (deployment) => {
      const href = serverPath(`/deployments/${deployment.id}`);
      if (deployment.status === 'success') {
        toast.success(<DeployToastBody label="Deploy succeeded" deployment={deployment} href={href} />, { duration: 6000 });
      } else if (deployment.status === 'failed' || deployment.status === 'cancelled') {
        toast.error(
          <DeployToastBody label={deployment.status === 'failed' ? 'Deploy failed' : 'Deploy cancelled'} deployment={deployment} href={href} />,
          { duration: 6000 }
        );
      }
    },
    [serverPath]
  );

  const { deployments, deploying } = useActiveDeployments({ serverId: server.id, onFinished: handleFinished });

  return <AppShell deploying={deploying} outletContext={{ activeDeployments: deployments }} />;
}

function Centered({ children }) {
  return <div className="flex min-h-dvh items-center justify-center bg-[var(--bg)] px-4 py-10">{children}</div>;
}

export function ServerLayout() {
  const { serverId } = useParams();
  const navigate = useNavigate();
  const [state, setState] = useState({ id: null, server: null, error: null });

  const load = useCallback(() => {
    let cancelled = false;
    setState({ id: serverId, server: null, error: null });
    serversApi
      .get(serverId)
      .then((data) => {
        if (!cancelled) setState({ id: serverId, server: data.server, error: null });
      })
      .catch((err) => {
        if (!cancelled) setState({ id: serverId, server: null, error: err });
      });
    return () => {
      cancelled = true;
    };
  }, [serverId]);

  useEffect(() => load(), [load]);

  const current = state.id === serverId ? state : { server: null, error: null };

  if (current.error) {
    const notFound = current.error instanceof ApiError && current.error.status === 404;
    return (
      <Centered>
        <div className="card w-full max-w-[400px] rounded-lg p-8 text-center">
          <Logo className="mx-auto mb-4 h-10 w-10" />
          <div className="mx-auto mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--danger-bg)] text-[var(--danger-fg)]">
            <ServerCrash className="h-4 w-4" />
          </div>
          <h1 className="mb-2 text-xl font-semibold tracking-tight text-[var(--text)]">
            {notFound ? 'Server not found' : "Couldn't load server"}
          </h1>
          <p className="mb-6 text-sm text-[var(--text-muted)]">
            {notFound ? 'This server is not registered, or it was removed.' : current.error.message}
          </p>
          <div className="flex flex-col gap-2">
            {notFound ? null : <Button onClick={load}>Retry</Button>}
            <Button variant={notFound ? 'primary' : 'ghost'} className="w-full" onClick={() => navigate('/dashboard')}>
              Back to Servers
            </Button>
          </div>
        </div>
      </Centered>
    );
  }

  if (!current.server) {
    return (
      <Centered>
        <Loader fullscreen />
      </Centered>
    );
  }

  return (
    <ServerProvider server={current.server}>
      <ServerShell key={current.server.id} />
    </ServerProvider>
  );
}
