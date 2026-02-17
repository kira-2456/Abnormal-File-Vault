import React from 'react';
import type { FileListParams } from '../types/file';
import { FunnelIcon, XMarkIcon } from '@heroicons/react/24/outline';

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

export const DocumentFilters: React.FC<DocumentFiltersProps> = ({ filters, onChange }) => {
  const handleChange = (field: keyof FileListParams, value: string | number | boolean) => {
    onChange({ [field]: value });
  };

  const clearFilters = () => {
    onChange(defaultFilters);
  };

  return (
    <div className="p-4 rounded-lg bg-gray-50 border border-gray-200">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <FunnelIcon className="h-5 w-5 text-gray-500" />
          Search & filter
        </h2>
        <button
          type="button"
          onClick={clearFilters}
          className="inline-flex items-center gap-1 text-sm text-red-600 hover:text-red-700 font-medium"
        >
          <XMarkIcon className="h-4 w-4" />
          Clear
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Search by name</label>
          <input
            type="text"
            placeholder="Filename..."
            value={filters.search ?? ''}
            onChange={(e) => handleChange('search', e.target.value)}
            className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">File type</label>
          <input
            type="text"
            placeholder="e.g. image/png"
            value={filters.file_type ?? ''}
            onChange={(e) => handleChange('file_type', e.target.value)}
            className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Min size (bytes)</label>
          <input
            type="number"
            placeholder="e.g. 1024"
            value={filters.min_size ?? ''}
            onChange={(e) => handleChange('min_size', e.target.value)}
            className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Max size (bytes)</label>
          <input
            type="number"
            placeholder="e.g. 1048576"
            value={filters.max_size ?? ''}
            onChange={(e) => handleChange('max_size', e.target.value)}
            className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Date from</label>
          <input
            type="date"
            value={filters.date_after ?? ''}
            onChange={(e) => handleChange('date_after', e.target.value)}
            className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Date to</label>
          <input
            type="date"
            value={filters.date_before ?? ''}
            onChange={(e) => handleChange('date_before', e.target.value)}
            className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>
      </div>
      <div className="mt-3 flex items-center">
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(filters.duplicates_only)}
            onChange={(e) => handleChange('duplicates_only', e.target.checked)}
            className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
          />
          <span className="text-sm text-gray-700">Only show files with duplicates</span>
        </label>
      </div>
    </div>
  );
};
