import type { ReactNode } from 'react';

export function MainPanel({ children }: { children: ReactNode }) {
  return (
    <div className="flex-1 flex flex-col overflow-y-auto p-6 gap-4">
      {children}
    </div>
  );
}
