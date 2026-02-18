import React, { useEffect, useRef } from 'react';
import type { File as FileType } from '../types/file';

export interface DeleteFileModalProps {
  file: FileType | null;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
  isDeleting?: boolean;
}

export const DeleteFileModal: React.FC<DeleteFileModalProps> = ({
  file,
  onConfirm,
  onCancel,
  isDeleting = false,
}) => {
  const cancelButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!file) return;
    cancelButtonRef.current?.focus();
  }, [file]);

  useEffect(() => {
    if (!file) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [file, onCancel]);

  if (!file) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-dialog-title"
      aria-describedby="delete-dialog-description"
    >
      <div
        className="bg-white rounded-lg shadow-xl max-w-md w-full p-6"
        onKeyDown={(e) => e.stopPropagation()}
      >
        <h3 id="delete-dialog-title" className="text-lg font-semibold text-gray-900">
          Delete file?
        </h3>
        <p id="delete-dialog-description" className="mt-2 text-sm text-gray-600">
          Delete &quot;{file.original_filename}&quot;? This will remove the file for all
          references.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            ref={cancelButtonRef}
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50"
          >
            {isDeleting ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
};
