import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastProvider } from '../contexts/ToastContext';
import { FileList } from './FileList';
import { fileService } from '../services/fileService';

jest.mock('../services/fileService');

const mockGetFiles = fileService.getFiles as jest.Mock;
const mockDeleteFile = fileService.deleteFile as jest.Mock;

function paginated(results: unknown[], count?: number) {
  return { count: count ?? results.length, next: null, previous: null, results };
}

function renderFileList(filters = {}) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <FileList filters={filters} />
      </ToastProvider>
    </QueryClientProvider>
  );
}

describe('FileList', () => {
  beforeEach(() => {
    mockGetFiles.mockReset();
    mockDeleteFile.mockReset();
  });

  it('shows loading state while fetching', () => {
    mockGetFiles.mockImplementation(() => new Promise(() => {}));
    renderFileList();
    expect(document.querySelector('.animate-pulse')).toBeInTheDocument();
  });

  it('shows error message when fetch fails', async () => {
    mockGetFiles.mockRejectedValue(new Error('Network error'));
    renderFileList();
    expect(await screen.findByText(/Failed to load files/i)).toBeInTheDocument();
  });

  it('shows empty state when no files', async () => {
    mockGetFiles.mockResolvedValue(paginated([]));
    renderFileList();
    expect(await screen.findByText(/No files/i)).toBeInTheDocument();
    expect(screen.getByText(/Upload a file or adjust filters/i)).toBeInTheDocument();
  });

  it('renders file rows when data returned', async () => {
    const files = [
      {
        id: '1',
        original_filename: 'doc.pdf',
        file_type: 'application/pdf',
        size: 1024,
        uploaded_at: '2024-01-01T12:00:00Z',
        file: '/media/x.pdf',
        reference_count: 1,
      },
    ];
    mockGetFiles.mockResolvedValue(paginated(files));
    renderFileList();
    expect(await screen.findByText('doc.pdf')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Download/i })).toBeInTheDocument();
    expect(screen.getByTitle(/Delete file/i)).toBeInTheDocument();
  });

  it('shows duplicate badge when reference_count > 1', async () => {
    mockGetFiles.mockResolvedValue(paginated([
      {
        id: '1',
        original_filename: 'dup.txt',
        file_type: 'text/plain',
        size: 10,
        uploaded_at: '2024-01-01T12:00:00Z',
        file: '/media/x.txt',
        reference_count: 3,
      },
    ]));
    renderFileList();
    expect(await screen.findByText(/3 duplicates/)).toBeInTheDocument();
  });

  it('calls getFiles with filters and pagination params', async () => {
    mockGetFiles.mockResolvedValue(paginated([]));
    renderFileList({ search: 'foo' });
    await waitFor(() => {
      expect(mockGetFiles).toHaveBeenCalledWith(expect.objectContaining({ search: 'foo', page: 1, page_size: 10 }));
    });
  });

  it('shows pagination when more than one page', async () => {
    const many = Array.from({ length: 10 }, (_, i) => ({
      id: String(i),
      original_filename: `f${i}.txt`,
      file_type: 'text/plain',
      size: 1,
      uploaded_at: '',
      file: '',
      reference_count: 1,
    }));
    mockGetFiles.mockResolvedValue(paginated(many, 25));
    renderFileList();
    await screen.findByText('f0.txt');
    expect(screen.getByLabelText(/File list pagination/i)).toBeInTheDocument();
    expect(screen.getByText(/Page 1 of 3/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Next page/i })).toBeInTheDocument();
  });

  it('opens delete confirmation dialog when delete button is clicked', async () => {
    mockGetFiles.mockResolvedValue(paginated([
      { id: 'del-1', original_filename: 'a.txt', file_type: 'text/plain', size: 1, uploaded_at: '', file: '', reference_count: 1 },
    ]));
    renderFileList();
    await screen.findByText('a.txt');
    const deleteBtn = screen.getByRole('button', { name: /Delete a\.txt/i });
    fireEvent.click(deleteBtn);
    expect(screen.getByRole('dialog', { name: /Delete file\?/i })).toBeInTheDocument();
    expect(screen.getByText(/Delete "a\.txt"\?/)).toBeInTheDocument();
    expect(screen.getByText(/This will remove the file for all references/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Cancel/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Delete$/i })).toBeInTheDocument();
  });

  it('Cancel in confirmation dialog closes without deleting', async () => {
    mockGetFiles.mockResolvedValue(paginated([
      { id: 'del-1', original_filename: 'a.txt', file_type: 'text/plain', size: 1, uploaded_at: '', file: '', reference_count: 1 },
    ]));
    renderFileList();
    await screen.findByText('a.txt');
    fireEvent.click(screen.getByRole('button', { name: /Delete a\.txt/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Cancel/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(mockDeleteFile).not.toHaveBeenCalled();
  });

  it('Escape closes confirmation dialog without deleting', async () => {
    mockGetFiles.mockResolvedValue(paginated([
      { id: 'del-1', original_filename: 'a.txt', file_type: 'text/plain', size: 1, uploaded_at: '', file: '', reference_count: 1 },
    ]));
    renderFileList();
    await screen.findByText('a.txt');
    fireEvent.click(screen.getByRole('button', { name: /Delete a\.txt/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(mockDeleteFile).not.toHaveBeenCalled();
  });

  it('confirm Delete in dialog calls deleteFile and shows toast', async () => {
    mockGetFiles.mockResolvedValue(paginated([
      { id: 'del-1', original_filename: 'a.txt', file_type: 'text/plain', size: 1, uploaded_at: '', file: '', reference_count: 1 },
    ]));
    mockDeleteFile.mockResolvedValue(undefined);
    renderFileList();
    await screen.findByText('a.txt');
    fireEvent.click(screen.getByRole('button', { name: /Delete a\.txt/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Delete$/i }));
    await waitFor(() => {
      expect(mockDeleteFile).toHaveBeenCalledWith('del-1');
    });
    expect(await screen.findByText(/File deleted successfully/i)).toBeInTheDocument();
  });
});
