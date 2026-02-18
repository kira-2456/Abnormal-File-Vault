import React, { useState, useCallback } from 'react';

import { FileList } from './components/FileList';
import type { FileListParams } from './types/file';
import { FileUpload } from './components/FileUpload';
import { StorageSummary } from './components/StorageSummary';
import { DocumentFilters } from './components/DocumentFilters';

const defaultFilters: FileListParams = {
  search: '',
  file_type: '',
  min_size: '',
  max_size: '',
  date_after: '',
  date_before: '',
  duplicates_only: false,
};

function App() {
  const [filters, setFilters] = useState<FileListParams>(defaultFilters);
  const mainRef = React.useRef<HTMLElement>(null);

  const handleSkipClick = useCallback((e: React.MouseEvent<HTMLAnchorElement>) => {
    mainRef.current?.focus();
  }, []);

  const handleUploadSuccess = useCallback(() => {
    // Queries invalidated in FileUpload mutation; optional hook for future use
  }, []);

  const handleFilterChange = useCallback((updates: Partial<FileListParams>) => {
    setFilters((prev) => ({ ...prev, ...updates }));
  }, []);

  return (
    <div className="min-h-screen bg-gray-100">
      <a
        href="#main-content"
        onClick={handleSkipClick}
        className="fixed -left-[9999px] z-[100] px-4 py-2 bg-indigo-600 text-white rounded-md outline-none ring-2 ring-offset-2 ring-indigo-500 focus:left-4 focus:top-4"
      >
        Skip to main content
      </a>
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold text-gray-900">Abnormal Security - File Hub</h1>
          <p className="mt-1 text-sm text-gray-500">
            File management with deduplication and filters
          </p>
        </div>
      </header>
      <main id="main-content" ref={mainRef} className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8" tabIndex={-1}>
        <div className="px-4 py-6 sm:px-0 space-y-6">
          <StorageSummary />
          {/* Primary CTA: Upload — strongest visual weight */}
          <div className="bg-white shadow-md ring-2 ring-indigo-100 rounded-xl p-6 border border-indigo-50">
            <FileUpload onUploadSuccess={handleUploadSuccess} />
          </div>
          {/* Secondary: Filters — muted */}
          <DocumentFilters filters={filters} onChange={handleFilterChange} />
          <div className="bg-white shadow sm:rounded-lg">
            <FileList filters={filters} />
          </div>
        </div>
      </main>
      <footer className="bg-white shadow mt-8">
        <div className="max-w-7xl mx-auto py-4 px-4 sm:px-6 lg:px-8">
          <p className="text-center text-sm text-gray-500">
            © 2024 File Hub. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;
