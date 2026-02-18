import React from 'react';
import { render, screen } from '@testing-library/react';
import { fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastProvider } from '../contexts/ToastContext';
import { FileUpload } from './FileUpload';
import { fileService } from '../services/fileService';

jest.mock('../services/fileService');

const mockUpload = fileService.uploadFile as jest.Mock;

function renderUpload(onUploadSuccess = jest.fn()) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <FileUpload onUploadSuccess={onUploadSuccess} />
      </ToastProvider>
    </QueryClientProvider>
  );
}

describe('FileUpload', () => {
  beforeEach(() => {
    mockUpload.mockReset();
  });

  it('renders heading and choose file label', () => {
    renderUpload();
    expect(screen.getByRole('heading', { name: /Upload file/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/Choose a file or drop it here/i)).toBeInTheDocument();
  });

  it('Upload button is disabled when no file selected', () => {
    renderUpload();
    expect(screen.getByRole('button', { name: /Upload/i })).toBeDisabled();
  });

  it('shows selected filename after file selection', () => {
    renderUpload();
    const input = screen.getByLabelText(/Choose a file or drop it here/i);
    const file = new File(['x'], 'test.txt', { type: 'text/plain' });
    fireEvent.change(input, { target: { files: [file] } });
    expect(screen.getByText(/Selected: test.txt/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Upload/i })).not.toBeDisabled();
  });

  it('Upload button is disabled when no file so no request is sent', () => {
    renderUpload();
    const btn = screen.getByRole('button', { name: /Upload/i });
    expect(btn).toBeDisabled();
    expect(mockUpload).not.toHaveBeenCalled();
  });

  it('calls uploadFile and onUploadSuccess on success', async () => {
    const onSuccess = jest.fn();
    mockUpload.mockResolvedValue({ id: '1', message: 'File uploaded.', is_duplicate: false });
    renderUpload(onSuccess);
    const input = screen.getByLabelText(/Choose a file or drop it here/i);
    const file = new File(['x'], 'a.txt', { type: 'text/plain' });
    fireEvent.change(input, { target: { files: [file] } });
    fireEvent.click(screen.getByRole('button', { name: /Upload/i }));
    await screen.findByText(/File uploaded/i);
    expect(mockUpload).toHaveBeenCalledWith(file, expect.any(Function));
    expect(onSuccess).toHaveBeenCalled();
  });

  it('shows upload progress bar when upload reports progress', async () => {
    mockUpload.mockImplementation((file: File, onProgress?: (p: number) => void) => {
      onProgress?.(50);
      return new Promise((resolve) =>
        setTimeout(() => resolve({ id: '1', message: 'File uploaded.', is_duplicate: false }), 50)
      );
    });
    renderUpload();
    const input = screen.getByLabelText(/Choose a file or drop it here/i);
    fireEvent.change(input, { target: { files: [new File(['x'], 'a.txt', { type: 'text/plain' })] } });
    fireEvent.click(screen.getByRole('button', { name: /Upload/i }));
    expect(await screen.findByText('50%')).toBeInTheDocument();
    const progressbar = screen.getByRole('progressbar', { name: /Upload progress/i });
    expect(progressbar).toHaveAttribute('aria-valuenow', '50');
  });

  it('shows drop zone label for drag and drop', () => {
    renderUpload();
    expect(screen.getByText(/Choose a file or drop it here/i)).toBeInTheDocument();
    expect(screen.getByRole('region', { name: /Upload area.*Drop a file here/i })).toBeInTheDocument();
  });

  it('highlights drop zone on drag over', () => {
    renderUpload();
    const dropZone = screen.getByRole('region', { name: /Upload area.*Drop a file here/i });
    fireEvent.dragOver(dropZone);
    expect(dropZone).toHaveClass('border-indigo-500');
    expect(dropZone).toHaveClass('bg-indigo-50');
  });

  it('removes highlight on drag leave', () => {
    renderUpload();
    const dropZone = screen.getByRole('region', { name: /Upload area.*Drop a file here/i });
    fireEvent.dragOver(dropZone);
    fireEvent.dragLeave(dropZone);
    expect(dropZone).not.toHaveClass('border-indigo-500');
  });

  it('sets selected file when file is dropped', () => {
    renderUpload();
    const dropZone = screen.getByRole('region', { name: /Upload area.*Drop a file here/i });
    const file = new File(['dropped'], 'dropped.txt', { type: 'text/plain' });
    fireEvent.drop(dropZone, {
      dataTransfer: {
        files: [file],
        items: [],
        types: [],
      },
    });
    expect(screen.getByText(/Selected: dropped\.txt/i)).toBeInTheDocument();
  });
});
