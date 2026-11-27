import React from 'react';
import type { FindingRecord } from '../../types/finding.ts';
import { RotateCcw, X, Loader2 } from 'lucide-react';

interface RestoreConfirmationDialogProps {
  finding: FindingRecord | null;
  isRestoring: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const RestoreConfirmationDialog: React.FC<RestoreConfirmationDialogProps> = ({
  finding,
  isRestoring,
  onCancel,
  onConfirm,
}) => {
  if (!finding) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={() => !isRestoring && onCancel()}
    >
      <div
        className="bg-white rounded-[6px] max-w-sm w-full p-6 space-y-4 shadow-md border border-[#E5E7EB]"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-center justify-between pb-2 border-b border-[#E5E7EB]">
          <div className="flex items-center gap-2 text-[#9E2638]">
            <RotateCcw className="w-4 h-4" />
            <h3 className="font-bold text-sm text-[#000000]">Konfirmasi Kembalikan Laporan</h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={isRestoring}
            className="text-[#666666] hover:text-[#000000] cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-[#333333] leading-relaxed">
          Apakah Anda yakin ingin mengembalikan laporan{' '}
          <strong className="text-[#000000]">{finding.referenceNo}</strong> ke daftar Temuan K3 aktif?
          Status, riwayat status, dan foto bukti akan tetap dipertahankan.
        </p>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E5E7EB]">
          <button
            type="button"
            onClick={onCancel}
            disabled={isRestoring}
            className="px-3 py-1.5 text-xs font-semibold text-[#333333] bg-white border border-[#E5E7EB] hover:bg-[#F7F8FA] rounded-[4px] transition-colors cursor-pointer disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isRestoring}
            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#9E2638] hover:bg-[#7F1F2E] rounded-[4px] transition-colors disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
          >
            {isRestoring ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Mengembalikan...</span>
              </>
            ) : (
              <>
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Ya, Restore Laporan</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default RestoreConfirmationDialog;
