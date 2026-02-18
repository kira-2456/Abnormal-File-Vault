import React, { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DocumentIcon, TrashIcon, ArrowDownTrayIcon } from '@heroicons/react/24/outline';

import { useToast } from '../contexts/ToastContext';
import { fileService } from '../services/fileService';
import type { File as FileType, FileListParams } from '../types/file';
import { DeleteFileModal } from './DeleteFileModal';

export interface FileListProps {
  filters?: FileListParams;
}

export const FileList: React.FC<FileListProps> = ({ filters = {} }) => {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [fileToDelete, setFileToDelete] = useState<FileType | null>(null);

  const { data: files, isLoading, error } = useQuery({
    queryKey: ['files', filters],
    queryFn: () => fileService.getFiles(filters),
  });

  const deleteMutation = useMutation({
    mutationFn: fileService.deleteFile,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['files'] });
      queryClient.invalidateQueries({ queryKey: ['storageStats'] });
      toast.success('File deleted successfully');
      setFileToDelete(null);
    },
    onError: () => {
      toast.error('Failed to delete file. Please try again.');
    },
  });

  const downloadMutation = useMutation({
    mutationFn: ({ id, filename }: { id: string; filename: string }) =>
      fileService.downloadFileById(id, filename),
  });

  const handleDeleteClick = useCallback((file: FileType) => {
    setFileToDelete(file);
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    if (!fileToDelete) return;
    try {
      await deleteMutation.mutateAsync(fileToDelete.id);
    } catch (err) {
      console.error('Delete error:', err);
    }
  }, [fileToDelete, deleteMutation]);

  const handleCancelDelete = useCallback(() => {
    setFileToDelete(null);
  }, []);

  const handleDownload = async (file: FileType) => {
    try {
      await downloadMutation.mutateAsync({
        id: file.id,
        filename: file.original_filename,
      });
    } catch (err) {
      console.error('Download error:', err);
    }
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-gray-200 rounded w-1/4" />
          <div className="space-y-3">
            <div className="h-8 bg-gray-200 rounded" />
            <div className="h-8 bg-gray-200 rounded" />
            <div className="h-8 bg-gray-200 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border-l-4 border-red-400 p-4">
          <p className="text-sm text-red-700">Failed to load files. Please try again.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <h2 className="text-xl font-semibold text-gray-900 mb-4">Uploaded files</h2>
      {!files || files.length === 0 ? (
        <div className="text-center py-12">
          <DocumentIcon className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No files</h3>
          <p className="mt-1 text-sm text-gray-500">Upload a file or adjust filters</p>
        </div>
      ) : (
        <ul className="divide-y divide-gray-200">
          {files.map((file) => (
            <li key={file.id} className="py-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <DocumentIcon className="h-8 w-8 text-gray-400 flex-shrink-0" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {file.original_filename}
                    </p>
                    {file.reference_count != null && file.reference_count > 1 && (
                      <span
                        className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-amber-100 text-amber-800"
                        title="This file has duplicate uploads"
                      >
                        {file.reference_count} duplicates
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-500">
                    {file.file_type} · {(file.size / 1024).toFixed(2)} KB ·{' '}
                    {new Date(file.uploaded_at).toLocaleString()}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => handleDownload(file)}
                  disabled={downloadMutation.isPending}
                  className="inline-flex items-center px-3 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
                >
                  <ArrowDownTrayIcon className="h-4 w-4 mr-1" />
                  Download
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteClick(file)}
                  disabled={deleteMutation.isPending}
                  title="Delete file"
                  aria-label={`Delete ${file.original_filename}`}
                  className="p-2 rounded-md text-gray-400 hover:text-white hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 transition-colors"
                >
                  <TrashIcon className="h-5 w-5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <DeleteFileModal
        file={fileToDelete}
        onConfirm={handleConfirmDelete}
        onCancel={handleCancelDelete}
        isDeleting={deleteMutation.isPending}
      />
    </div>
  );
};
