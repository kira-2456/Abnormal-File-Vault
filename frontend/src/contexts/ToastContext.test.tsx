import React from 'react';
import { render, screen, act, fireEvent } from '@testing-library/react';
import { ToastProvider, useToast } from './ToastContext';

function Consumer({ action }: { action: 'success' | 'error' | 'show' }) {
  const toast = useToast();
  return (
    <button
      type="button"
      onClick={() => {
        if (action === 'success') toast.success('Success message');
        else if (action === 'error') toast.error('Error message');
        else toast.show('Info message', 'info');
      }}
    >
      Show toast
    </button>
  );
}

describe('ToastContext', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('useToast throws when used outside ToastProvider', () => {
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Consumer action="success" />)).toThrow(
      'useToast must be used within ToastProvider'
    );
    consoleSpy.mockRestore();
  });

  it('success adds a toast and displays message', async () => {
    render(
      <ToastProvider>
        <Consumer action="success" />
      </ToastProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: /Show toast/i }));
    expect(await screen.findByText('Success message')).toBeInTheDocument();
    const region = screen.getByRole('region', { name: /Notifications/i });
    expect(region).toBeInTheDocument();
    expect(region).toHaveAttribute('aria-live', 'polite');
  });

  it('toast messages have role status for screen reader announcements', async () => {
    render(
      <ToastProvider>
        <Consumer action="success" />
      </ToastProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: /Show toast/i }));
    expect(await screen.findByText('Success message')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Success message');
  });

  it('error adds a toast with error message', async () => {
    render(
      <ToastProvider>
        <Consumer action="error" />
      </ToastProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: /Show toast/i }));
    expect(await screen.findByText('Error message')).toBeInTheDocument();
  });

  it('show with type info displays message', async () => {
    render(
      <ToastProvider>
        <Consumer action="show" />
      </ToastProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: /Show toast/i }));
    expect(await screen.findByText('Info message')).toBeInTheDocument();
  });

  it('toast is removed after auto-dismiss timeout', async () => {
    render(
      <ToastProvider>
        <Consumer action="success" />
      </ToastProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: /Show toast/i }));
    expect(await screen.findByText('Success message')).toBeInTheDocument();
    act(() => {
      jest.advanceTimersByTime(3500);
    });
    expect(screen.queryByText('Success message')).not.toBeInTheDocument();
  });
});
