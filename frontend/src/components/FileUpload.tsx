import React, { useState } from 'react';
import { fileService } from '../services/fileService';
import { CloudArrowUpIcon } from '@heroicons/react/24/outline';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { UploadResponse } from '../types/file';
import axios from 'axios';

interface FileUploadProps {
  onUploadSuccess: () => void;
}

export const FileUpload: React.FC<FileUploadProps> = ({ onUploadSuccess }) => {
  const [selectedFile, setSelectedFile] = useState<globalThis.File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const uploadMutation = useMutation({
    mutationFn: fileService.uploadFile,
    onSuccess: (data: UploadResponse) => {
      queryClient.invalidateQueries({ queryKey: ['files'] });
      queryClient.invalidateQueries({ queryKey: ['storageStats'] });
      setSelectedFile(null);
      setError(null);
      setSuccessMessage(data.message ?? (data.is_duplicate ? 'Duplicate detected; no extra storage used.' : 'File uploaded.'));
      onUploadSuccess();
    },
    onError: (err) => {
      const msg =
        axios.isAxiosError(err) && err.response?.data?.error
          ? String(err.response.data.error)
          : 'Upload failed. Please try again.';
      setError(msg);
      setSuccessMessage(null);
    },
  });

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setError(null);
      setSuccessMessage(null);
    }
    event.target.value = ''; // Reset so re-selecting the same file triggers onChange again
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setError('Please select a file');
      return;
    }
    setError(null);
    setSuccessMessage(null);
    try {
      await uploadMutation.mutateAsync(selectedFile);
    } catch {
      // Handled in onError
    }
  };

  return (
    <div>
      <div className="flex items-center mb-4">
        <CloudArrowUpIcon className="h-6 w-6 text-indigo-600 mr-2" />
        <h2 className="text-xl font-semibold text-gray-900">Upload file</h2>
      </div>
      <div className="space-y-4">
        <div className="flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-lg">
          <div className="space-y-1 text-center">
            <label htmlFor="file-upload" className="cursor-pointer text-sm font-medium text-indigo-600 hover:text-indigo-500">
              Choose a file
            </label>
            <input
              id="file-upload"
              type="file"
              className="sr-only"
              onChange={handleFileSelect}
              disabled={uploadMutation.isPending}
            />
            <p className="text-xs text-gray-500">Max 10 MB. Allowed: PDF, images, docs, etc.</p>
          </div>
        </div>
        {selectedFile && (
          <p className="text-sm text-gray-600">Selected: {selectedFile.name}</p>
        )}
        {error && (
          <div className="text-sm text-red-700 bg-red-50 p-3 rounded-md">{error}</div>
        )}
        {successMessage && (
          <div
            className={`text-sm p-3 rounded-md ${
              uploadMutation.data?.is_duplicate
                ? 'text-amber-800 bg-amber-50'
                : 'text-green-800 bg-green-50'
            }`}
          >
            {successMessage}
          </div>
        )}
        <button
          type="button"
          onClick={handleUpload}
          disabled={!selectedFile || uploadMutation.isPending}
          className="w-full flex justify-center items-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {uploadMutation.isPending ? (
            <>
              <svg
                className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              Uploading...
            </>
          ) : (
            'Upload'
          )}
        </button>
      </div>
    </div>
  );
};
