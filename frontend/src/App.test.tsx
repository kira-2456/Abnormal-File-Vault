import React from 'react';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastProvider } from './contexts/ToastContext';
import App from './App';

jest.mock('./services/fileService', () => ({
  fileService: {
    getFiles: jest.fn(() => Promise.resolve({ count: 0, results: [], next: null, previous: null })),
    getStorageStats: jest.fn(() => Promise.resolve({ total_files: 0, unique_files: 0, duplicate_entries: 0, total_size_bytes: 0, total_size_mb: 0, space_saved_bytes: 0, space_saved_mb: 0 })),
    uploadFile: jest.fn(),
    deleteFile: jest.fn(),
    downloadFileById: jest.fn(),
  },
}));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false },
    mutations: { retry: false },
  },
});

function renderApp() {
  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <App />
      </ToastProvider>
    </QueryClientProvider>
  );
}

describe('App', () => {
  beforeEach(() => {
    queryClient.clear();
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => {
    (console.error as jest.Mock).mockRestore();
  });

  it('renders header with title and subtitle', () => {
    renderApp();
    expect(screen.getByRole('heading', { name: /Abnormal Security - File Hub/i })).toBeInTheDocument();
    expect(screen.getByText(/File management with deduplication and filters/i)).toBeInTheDocument();
  });

  it('renders main sections', async () => {
    renderApp();
    expect(screen.getByText(/Upload file/i)).toBeInTheDocument();
    expect(screen.getByText(/Search & filter/i)).toBeInTheDocument();
    expect(await screen.findByText(/Uploaded files|No files|Failed to load/i, {}, { timeout: 5000 })).toBeInTheDocument();
  });

  it('renders skip link and main landmark for accessibility', () => {
    renderApp();
    const skipLink = screen.getByRole('link', { name: /Skip to main content/i });
    expect(skipLink).toBeInTheDocument();
    expect(skipLink).toHaveAttribute('href', '#main-content');
    const main = document.getElementById('main-content');
    expect(main).toBeInTheDocument();
    expect(main?.tagName).toBe('MAIN');
  });

  it('renders footer', () => {
    renderApp();
    expect(screen.getByText(/© 2024 File Hub/i)).toBeInTheDocument();
  });

  it('renders storage section (loading, summary, or unavailable)', () => {
    renderApp();
    expect(
      screen.getByText(/Storage summary|Loading storage stats|Storage stats unavailable/i)
    ).toBeInTheDocument();
  });
});
