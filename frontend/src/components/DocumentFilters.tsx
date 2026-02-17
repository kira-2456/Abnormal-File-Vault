import React, { useState, useEffect } from 'react';
import { FunnelIcon, XMarkIcon, CheckIcon } from '@heroicons/react/24/outline';

import type { FileListParams } from '../types/file';

export interface DocumentFiltersProps {
  filters: FileListParams;
  onChange: (updates: Partial<FileListParams>) => void;
}

const defaultFilters: FileListParams = {
  search: '',
  file_type: '',
  min_size: '',
  max_size: '',
  date_after: '',
  date_before: '',
  duplicates_only: false,
};

function countActiveFilters(f: FileListParams): number {
  return Object.entries(f).filter(
    ([, v]) => v !== '' && v !== false && v != null
  ).length;
}

export const DocumentFilters: React.FC<DocumentFiltersProps> = ({ filters, onChange }) => {
  const [draft, setDraft] = useState<FileListParams>(filters);
  const activeCount = countActiveFilters(filters);

  useEffect(() => {
    setDraft(filters);
  }, [filters]);

  const handleChange = (field: keyof FileListParams, value: string | number | boolean) => {
    setDraft((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'date_after' && value && next.date_before && String(next.date_before) < String(value)) {
        next.date_before = '';
      }
      if (field === 'date_before' && value && next.date_after && String(value) < String(next.date_after)) {
        next.date_after = '';
      }
      return next;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onChange(draft);
  };

  const clearFilters = () => {
    setDraft(defaultFilters);
    onChange(defaultFilters);
  };

  return (
    <div className="p-4 rounded-lg bg-gray-50 border border-gray-200">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-medium text-gray-700 flex items-center gap-2">
            <FunnelIcon className="h-4 w-4 text-gray-500" />
            Search & filter
            {activeCount > 0 && (
              <span className="text-xs font-normal text-gray-500">
                ({activeCount} applied)
              </span>
            )}
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Search by name</label>
            <input
              type="text"
              placeholder="Filename..."
              value={draft.search ?? ''}
              onChange={(e) => handleChange('search', e.target.value)}
              className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">File type</label>
            <input
              type="text"
              placeholder="e.g. image/png"
              value={draft.file_type ?? ''}
              onChange={(e) => handleChange('file_type', e.target.value)}
              className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Min size (bytes)</label>
            <input
              type="number"
              placeholder="e.g. 1024"
              value={draft.min_size ?? ''}
              onChange={(e) => handleChange('min_size', e.target.value)}
              className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Max size (bytes)</label>
            <input
              type="number"
              placeholder="e.g. 1048576"
              value={draft.max_size ?? ''}
              onChange={(e) => handleChange('max_size', e.target.value)}
              className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Date from</label>
            <input
              type="date"
              value={draft.date_after ?? ''}
              max={draft.date_before ?? undefined}
              onChange={(e) => handleChange('date_after', e.target.value)}
              className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Date to</label>
            <input
              type="date"
              value={draft.date_before ?? ''}
              min={draft.date_after ?? undefined}
              onChange={(e) => handleChange('date_before', e.target.value)}
              className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
        </div>
        <div className="flex items-center justify-between pt-2">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(draft.duplicates_only)}
              onChange={(e) => handleChange('duplicates_only', e.target.checked)}
              className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span className="text-sm text-gray-600">Only show files with duplicates</span>
          </label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-gray-600 bg-transparent border border-gray-300 hover:bg-gray-200/50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-400 transition-colors"
            >
              <XMarkIcon className="h-4 w-4" />
              Clear
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 shadow-sm transition-colors"
            >
              <CheckIcon className="h-4 w-4" />
              Apply filters
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
