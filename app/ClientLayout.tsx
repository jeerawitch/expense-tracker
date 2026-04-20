'use client';

import { useState } from 'react';
import Navigation from '@/components/Navigation';
import CloudExportPanel from '@/components/CloudExportPanel';

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const [showExport, setShowExport] = useState(false);

  return (
    <>
      <Navigation onExportHubClick={() => setShowExport(true)} />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">{children}</main>
      <CloudExportPanel isOpen={showExport} onClose={() => setShowExport(false)} />
    </>
  );
}
