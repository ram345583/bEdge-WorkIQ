import React from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export const Modal: React.FC<ModalProps> = ({
  title,
  onClose,
  children,
  maxWidthClass = 'max-w-[520px]',
}) => {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full ${maxWidthClass} bg-white rounded-2xl shadow-2xl border border-[#dfe4d8] overflow-hidden`}
      >
        <div className="px-7 pt-6 pb-3 flex items-center justify-between gap-4">
          <h2 className="text-lg font-bold text-[#152215]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-10 h-10 rounded-lg border border-[#3a6332] flex items-center justify-center text-[#1d2c1d] hover:bg-[#f4f7f1] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="px-7 pb-7 pt-2">{children}</div>
      </div>
    </div>
  );
};
