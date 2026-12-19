import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X, AlertTriangle, Loader2 } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: ReactNode;
  /** hide the header close button (e.g. while an action is in flight) */
  hideClose?: boolean;
  /** max-width utility class for the panel */
  maxWidth?: string;
}

/**
 * Portal-based modal with a backdrop, Escape-to-close, and body scroll lock.
 * Matches the dark neutral/indigo theme used across the dashboard.
 */
export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  hideClose = false,
  maxWidth = 'max-w-md',
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      {/* backdrop */}
      <button
        aria-label="Tutup"
        onClick={onClose}
        className="absolute inset-0 h-full w-full cursor-default bg-black/70 backdrop-blur-sm"
      />

      {/* panel */}
      <div
        className={`relative z-10 w-full ${maxWidth} overflow-hidden rounded-2xl border border-neutral-800 bg-neutral-900 shadow-2xl`}
      >
        {(title || !hideClose) && (
          <div className="flex items-start justify-between gap-4 border-b border-neutral-800 px-5 py-4">
            <div className="min-w-0">
              {title && <h2 className="text-base font-semibold text-white">{title}</h2>}
              {subtitle && <p className="mt-0.5 text-sm text-neutral-400">{subtitle}</p>}
            </div>
            {!hideClose && (
              <button
                onClick={onClose}
                title="Tutup"
                className="shrink-0 rounded-lg p-1.5 text-neutral-400 transition hover:bg-neutral-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        )}
        <div className="px-5 py-4">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** style the confirm button as destructive */
  destructive?: boolean;
  /** disables buttons and shows a spinner on confirm */
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** A themed confirmation dialog — replaces window.confirm() for destructive actions. */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Konfirmasi',
  cancelLabel = 'Batal',
  destructive = false,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal open={open} onClose={busy ? () => {} : onCancel} hideClose maxWidth="max-w-sm">
      <div className="flex gap-3">
        {destructive && (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-500/15">
            <AlertTriangle className="h-5 w-5 text-red-400" />
          </div>
        )}
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-white">{title}</h2>
          <p className="mt-1 text-sm text-neutral-400">{message}</p>
        </div>
      </div>

      <div className="mt-5 flex justify-end gap-2">
        <button
          onClick={onCancel}
          disabled={busy}
          className="rounded-lg border border-neutral-700 px-4 py-2 text-sm font-medium text-neutral-300 transition hover:bg-neutral-800 disabled:opacity-50"
        >
          {cancelLabel}
        </button>
        <button
          onClick={onConfirm}
          disabled={busy}
          className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white transition disabled:opacity-50 ${
            destructive ? 'bg-red-600 hover:bg-red-500' : 'bg-indigo-600 hover:bg-indigo-500'
          }`}
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
