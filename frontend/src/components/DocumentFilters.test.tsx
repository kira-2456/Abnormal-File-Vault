import React from 'react';
import { render, screen } from '@testing-library/react';
import { fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastProvider } from '../contexts/ToastContext';
import { DocumentFilters } from './DocumentFilters';
import type { FileListParams } from '../types/file';

function renderFilters(filters: FileListParams, onChange: (u: Partial<FileListParams>) => void) {
  const client = new QueryClient();
  return render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <DocumentFilters filters={filters} onChange={onChange} />
      </ToastProvider>
    </QueryClientProvider>
  );
}

describe('DocumentFilters', () => {
  it('renders Search & filter heading and Apply/Clear buttons', () => {
    const onChange = jest.fn();
    renderFilters({ search: '', file_type: '', min_size: '', max_size: '', date_after: '', date_before: '', duplicates_only: false }, onChange);
    expect(screen.getByText(/Search & filter/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Clear/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Apply filters/i })).toBeInTheDocument();
  });

  it('renders filter inputs from config', () => {
    renderFilters({ search: '', file_type: '', min_size: '', max_size: '', date_after: '', date_before: '', duplicates_only: false }, jest.fn());
    expect(screen.getByPlaceholderText(/Filename/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/image\/png/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/e\.g\. 1024/)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/e\.g\. 1048576/)).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: /Only show files with duplicates/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Apply filters/i })).toBeInTheDocument();
  });

  it('shows active count when filters applied', () => {
    renderFilters(
      { search: 'foo', file_type: '', min_size: '', max_size: '', date_after: '', date_before: '', duplicates_only: false },
      jest.fn()
    );
    expect(screen.getByText(/\(1 applied\)/)).toBeInTheDocument();
  });

  it('calls onChange with draft when Apply is clicked', () => {
    const onChange = jest.fn();
    renderFilters({ search: '', file_type: '', min_size: '', max_size: '', date_after: '', date_before: '', duplicates_only: false }, onChange);
    fireEvent.change(screen.getByPlaceholderText(/Filename/i), { target: { value: 'test' } });
    fireEvent.click(screen.getByRole('button', { name: /Apply filters/i }));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ search: 'test' }));
  });

  it('Clear resets filters and calls onChange with default', () => {
    const onChange = jest.fn();
    renderFilters(
      { search: 'x', file_type: '', min_size: '', max_size: '', date_after: '', date_before: '', duplicates_only: false },
      onChange
    );
    fireEvent.click(screen.getByRole('button', { name: /Clear/i }));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({
      search: '',
      file_type: '',
      duplicates_only: false,
    }));
  });
});
