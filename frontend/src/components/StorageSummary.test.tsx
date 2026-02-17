import React from 'react';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StorageSummary } from './StorageSummary';

const mockGetStorageStats = jest.fn();
jest.mock('../services/fileService', () => ({
  fileService: { getStorageStats: (...args: unknown[]) => mockGetStorageStats(...args) },
}));

function renderWithClient(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      {ui}
    </QueryClientProvider>
  );
}

describe('StorageSummary', () => {
  beforeEach(() => {
    mockGetStorageStats.mockReset();
  });

  it('shows loading state initially', () => {
    mockGetStorageStats.mockImplementation(() => new Promise(() => {}));
    renderWithClient(<StorageSummary />);
    expect(screen.getByText(/Loading storage stats/i)).toBeInTheDocument();
  });

  it('shows storage stats when loaded', async () => {
    mockGetStorageStats.mockResolvedValue({
      total_files: 10,
      unique_files: 8,
      duplicate_entries: 2,
      total_size_bytes: 1024,
      total_size_mb: 0.001,
      space_saved_bytes: 500,
      space_saved_mb: 0.0005,
    });
    renderWithClient(<StorageSummary />);
    expect(await screen.findByText('Storage summary')).toBeInTheDocument();
    expect(screen.getByText('8')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText(/0.001 MB/)).toBeInTheDocument();
    expect(screen.getByText(/0.0005 MB/)).toBeInTheDocument();
  });

  it('shows unavailable message on error', async () => {
    mockGetStorageStats.mockRejectedValue(new Error('Network error'));
    renderWithClient(<StorageSummary />);
    expect(await screen.findByText(/Storage stats unavailable/i)).toBeInTheDocument();
  });
});
