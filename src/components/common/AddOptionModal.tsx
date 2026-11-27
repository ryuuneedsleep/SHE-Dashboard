import React, { useState } from 'react';
import { X, PlusCircle, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import type { SeverityBand } from '../../types/finding.ts';
import { SEVERITY_BAND_OPTIONS } from '../../types/finding.ts';
import { dynamicOptionSchema, dynamicRiskOptionSchema } from '../../utils/validation.ts';

interface AddOptionModalProps {
  isOpen: boolean;
  title: string;
  fieldLabel: string;
  placeholder: string;
  showSeverityBand?: boolean;
  onClose: () => void;
  onSubmit: (label: string, severityBand?: SeverityBand) => Promise<void>;
}

const BAND_PREVIEW_COLORS: Record<SeverityBand, string> = {
  LOW: 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]',
  MEDIUM: 'bg-[#FEFCE8] text-[#854D0E] border-[#FEF08A]',
  HIGH: 'bg-[#FFF7ED] text-[#9A3412] border-[#FED7AA]',
  CRITICAL: 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]',
};

export const AddOptionModal: React.FC<AddOptionModalProps> = ({
  isOpen,
  title,
  fieldLabel,
  placeholder,
  showSeverityBand = false,
  onClose,
  onSubmit,
}) => {
  const [label, setLabel] = useState('');
  const [severityBand, setSeverityBand] = useState<SeverityBand>('MEDIUM');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (showSeverityBand) {
      const parsed = dynamicRiskOptionSchema.safeParse({ label, severityBand });
      if (!parsed.success) {
        setErrorMsg(parsed.error.issues[0]?.message || 'Input tidak valid.');
        return;
      }
    } else {
      const parsed = dynamicOptionSchema.safeParse({ label });
      if (!parsed.success) {
        setErrorMsg(parsed.error.issues[0]?.message || 'Input tidak valid.');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      await onSubmit(label.trim(), showSeverityBand ? severityBand : undefined);
      setSuccessMsg('Pilihan baru berhasil ditambahkan.');
      setTimeout(() => {
        onClose();
      }, 450);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menambahkan pilihan baru.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={() => !isSubmitting && onClose()}
    >
      <div
        className="bg-white rounded-[6px] max-w-sm w-full p-6 space-y-4 shadow-md border border-[#E5E7EB]"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-option-modal-title"
      >
        <div className="flex items-center justify-between pb-2 border-b border-[#E5E7EB]">
          <div className="flex items-center gap-2 text-[#000000] font-bold text-sm">
            <PlusCircle className="w-4 h-4 text-[#9E2638]" />
            <h3 id="add-option-modal-title">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="text-[#666666] hover:text-[#000000] cursor-pointer disabled:opacity-50"
            aria-label="Tutup dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          {errorMsg && (
            <div className="p-2.5 bg-[#FEF2F2] border border-[#FECACA] rounded-[4px] text-[#991B1B] text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-[#DC2626]" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-2.5 bg-[#F0FDF4] border border-[#BBF7D0] rounded-[4px] text-[#15803D] text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[#16A34A]" />
              <span>{successMsg}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#333333] mb-1">
              {fieldLabel} <span className="text-[#DC2636]">*</span>
            </label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder={placeholder}
              maxLength={60}
              autoFocus
              disabled={isSubmitting}
              className="w-full text-xs text-[#000000] rounded-[4px] border border-[#E5E7EB] py-2 px-3 bg-white focus:outline-none focus:border-[#9E2638] focus:ring-1 focus:ring-[#9E2638]"
            />
            <p className="text-[10px] text-[#666666] mt-1">
              Minimal 2 karakter, maksimal 60 karakter. Pilihan tidak boleh duplikat.
            </p>
          </div>

          {showSeverityBand && (
            <div>
              <label className="block text-xs font-semibold text-[#333333] mb-1">
                Klasifikasi Keparahan (Severity Band) <span className="text-[#DC2636]">*</span>
              </label>
              <select
                value={severityBand}
                onChange={(e) => setSeverityBand(e.target.value as SeverityBand)}
                disabled={isSubmitting}
                className="w-full text-xs text-[#000000] rounded-[4px] border border-[#E5E7EB] py-2 px-3 bg-white focus:outline-none focus:border-[#9E2638] focus:ring-1 focus:ring-[#9E2638]"
              >
                {SEVERITY_BAND_OPTIONS.map((band) => (
                  <option key={band.value} value={band.value}>
                    {band.label}
                  </option>
                ))}
              </select>
              <div className="mt-1.5 flex items-center gap-2">
                <span className="text-[10px] text-[#666666]">Pemetaan warna & KPI:</span>
                <span
                  className={`inline-flex items-center px-2 py-0.5 text-[10px] font-semibold rounded-[4px] border ${BAND_PREVIEW_COLORS[severityBand]}`}
                >
                  {severityBand}
                </span>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E5E7EB]">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-3.5 py-1.5 rounded-[4px] border border-[#E5E7EB] bg-white hover:bg-[#F7F8FA] text-xs font-semibold text-[#333333] transition-colors cursor-pointer disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-1.5 rounded-[4px] bg-[#9E2638] hover:bg-[#7F1F2E] text-white text-xs font-semibold transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <span>Simpan Pilihan</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddOptionModal;
