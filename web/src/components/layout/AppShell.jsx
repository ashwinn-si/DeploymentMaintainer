import { Outlet } from 'react-router-dom';
import { Header } from './Header.jsx';
import { DiskBanner } from '../DiskBanner.jsx';

export function AppShell({ deploying = false, outletContext }) {
  return (
    <div className="min-h-dvh bg-[var(--bg)]">
      <Header deploying={deploying} />
      <div className="mx-auto max-w-[1200px] px-4 pt-4 sm:px-6 empty:hidden">
        <DiskBanner />
      </div>
      <main className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6">
        <Outlet context={outletContext} />
      </main>
    </div>
  );
}
