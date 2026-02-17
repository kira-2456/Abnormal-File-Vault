import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChartBarIcon } from '@heroicons/react/24/outline';

import type { StorageStats } from '../types/file';
import { fileService } from '../services/fileService';

export const StorageSummary: React.FC = () => {
  const { data: stats, isLoading, error } = useQuery<StorageStats>({
    queryKey: ['storageStats'],
    queryFn: fileService.getStorageStats,
  });

  if (isLoading) {
    return (
      <div className="p-4 rounded-lg bg-white shadow border border-gray-200">
        <div className="flex items-center gap-2 text-gray-500">
          <ChartBarIcon className="h-5 w-5 animate-pulse" />
          <span className="text-sm">Loading storage stats…</span>
        </div>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="p-4 rounded-lg bg-gray-50 border border-gray-200">
        <p className="text-sm text-gray-500">Storage stats unavailable</p>
      </div>
    );
  }

  return (
    <div className="p-4 rounded-lg bg-white shadow border border-gray-200">
      <h2 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
        <ChartBarIcon className="h-5 w-5 text-indigo-600" />
        Storage summary
      </h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
        <StatCard label="Unique files" value={String(stats.unique_files)} />
        <StatCard label="With duplicates" value={String(stats.duplicate_entries)} />
        <StatCard label="Total size" value={`${stats.total_size_mb} MB`} />
        <StatCard label="Space saved" value={`${stats.space_saved_mb} MB`} highlight />
      </div>
    </div>
  );
};

const StatCard: React.FC<{ label: string; value: string; highlight?: boolean }> = ({
  label,
  value,
  highlight,
}) => (
  <div
    className={`rounded-md border p-3 text-center ${
      highlight ? 'border-green-300 bg-green-50' : 'border-gray-200 bg-gray-50'
    }`}
  >
    <div className="text-lg font-semibold text-gray-900">{value}</div>
    <div className="text-xs text-gray-500 uppercase tracking-wide">{label}</div>
  </div>
);
