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
    expect(screen.getByLabelText(/Choose a file/i)).toBeInTheDocument();
  });

  it('Upload button is disabled when no file selected', () => {
    renderUpload();
    expect(screen.getByRole('button', { name: /Upload/i })).toBeDisabled();
  });

  it('shows selected filename after file selection', () => {
    renderUpload();
    const input = screen.getByLabelText(/Choose a file/i);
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
    const input = screen.getByLabelText(/Choose a file/i);
    const file = new File(['x'], 'a.txt', { type: 'text/plain' });
    fireEvent.change(input, { target: { files: [file] } });
    fireEvent.click(screen.getByRole('button', { name: /Upload/i }));
    await screen.findByText(/File uploaded/i);
    expect(mockUpload).toHaveBeenCalledWith(file, expect.any(Function));
    expect(onSuccess).toHaveBeenCalled();
  });
});
