import React from 'react';
import { render, screen } from '@testing-library/react';
import { fireEvent } from '@testing-library/react';
import { DeleteFileModal } from './DeleteFileModal';

const mockFile = {
  id: '1',
  original_filename: 'test.pdf',
  file_type: 'application/pdf',
  size: 1024,
  uploaded_at: '2024-01-01T12:00:00Z',
  file: '/media/test.pdf',
  reference_count: 1,
};

describe('DeleteFileModal', () => {
  it('renders nothing when file is null', () => {
    const { container } = render(
      <DeleteFileModal file={null} onConfirm={jest.fn()} onCancel={jest.fn()} />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders dialog with title and filename when file is set', () => {
    render(
      <DeleteFileModal file={mockFile} onConfirm={jest.fn()} onCancel={jest.fn()} />
    );
    expect(screen.getByRole('dialog', { name: /Delete file\?/i })).toBeInTheDocument();
    expect(screen.getByText(/Delete "test\.pdf"\?/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Cancel/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Delete$/i })).toBeInTheDocument();
  });

  it('calls onCancel when Cancel is clicked', () => {
    const onCancel = jest.fn();
    render(
      <DeleteFileModal file={mockFile} onConfirm={jest.fn()} onCancel={onCancel} />
    );
    fireEvent.click(screen.getByRole('button', { name: /Cancel/i }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('calls onConfirm when Delete is clicked', () => {
    const onConfirm = jest.fn();
    render(
      <DeleteFileModal file={mockFile} onConfirm={onConfirm} onCancel={jest.fn()} />
    );
    fireEvent.click(screen.getByRole('button', { name: /^Delete$/i }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('traps focus: Tab from last button focuses first button', () => {
    render(
      <DeleteFileModal file={mockFile} onConfirm={jest.fn()} onCancel={jest.fn()} />
    );
    const cancelBtn = screen.getByRole('button', { name: /Cancel/i });
    const deleteBtn = screen.getByRole('button', { name: /^Delete$/i });
    deleteBtn.focus();
    expect(document.activeElement).toBe(deleteBtn);
    const dialog = screen.getByRole('dialog');
    const container = dialog.firstChild as HTMLElement;
    fireEvent.keyDown(container, { key: 'Tab', shiftKey: false });
    expect(document.activeElement).toBe(cancelBtn);
  });
});
