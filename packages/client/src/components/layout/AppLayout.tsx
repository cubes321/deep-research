import type { ReactNode } from 'react';

export function AppLayout({ sidebar, children }: { sidebar: ReactNode; children: ReactNode }) {
  return (
    <div className="flex h-screen bg-gray-950 text-gray-100">
      <aside className="w-72 border-r border-gray-800 flex flex-col shrink-0">
        {sidebar}
      </aside>
      <main className="flex-1 flex flex-col overflow-hidden">
        {children}
      </main>
    </div>
  );
}
