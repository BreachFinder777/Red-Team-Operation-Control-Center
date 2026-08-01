import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { colors } from '../theme';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  size?: 'md' | 'lg' | 'xl';
}

export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children, size = 'md' }) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const widths = { md: 'max-w-2xl', lg: 'max-w-4xl', xl: 'max-w-6xl' };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-8" style={{ background: 'rgba(8,9,11,0.72)' }}>
      <div className={`bg-panel w-full ${widths[size]} border border-edge overflow-hidden`}>
        {/* Header */}
        <div className="px-6 h-12 flex items-center justify-between border-b border-edge">
          <h2 className="text-sm font-semibold font-mono tracking-wide" style={{ color: colors.paper }}>{title}</h2>
          <button
            onClick={onClose}
            className="btn btn-ghost !h-8 !w-8 !px-0"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 max-h-[80vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};
