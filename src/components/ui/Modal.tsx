import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  description,
  children,
  maxWidth = 'md',
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const maxWidthStyles = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl',
  }[maxWidth];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-2 sm:p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/80 backdrop-blur-sm transition-opacity duration-200"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Dialog Surface */}
      <div
        role="dialog"
        aria-modal="true"
        className={`relative z-10 w-full ${maxWidthStyles} bg-[#0c0c0e] border border-white/[0.12] rounded-2xl shadow-2xl p-4 sm:p-6 overflow-hidden max-h-[92vh] sm:max-h-[90vh] flex flex-col modal-enter`}
      >
        {/* Header */}
        {(title || description) && (
          <div className="flex items-start justify-between gap-3 pb-3.5 sm:pb-4 border-b border-white/[0.08] mb-3.5 sm:mb-4 shrink-0">
            <div className="min-w-0">
              {title && <h3 className="text-base sm:text-lg font-semibold text-white tracking-tight">{title}</h3>}
              {description && <p className="text-[11px] sm:text-xs text-neutral-400 mt-0.5 leading-snug">{description}</p>}
            </div>
            <button
              onClick={onClose}
              className="text-neutral-400 hover:text-white p-1.5 min-w-[36px] min-h-[36px] grid place-items-center rounded-lg hover:bg-white/[0.06] transition-colors shrink-0 cursor-pointer"
              aria-label="Close dialog"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Content body */}
        <div className="overflow-y-auto overscroll-contain pr-0.5 flex-1">{children}</div>
      </div>
    </div>
  );
};
