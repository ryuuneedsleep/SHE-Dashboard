import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Plus, Check } from 'lucide-react';
import type { DynamicOptionItem, SeverityBand } from '../../types/finding.ts';

interface DynamicSelectOption extends DynamicOptionItem {
  severityBand?: SeverityBand;
}

interface DynamicSelectProps {
  value: string;
  options: DynamicSelectOption[];
  onChange: (value: string) => void;
  onAddNew: () => void;
  placeholder?: string;
  allowEmpty?: boolean;
  emptyLabel?: string;
  disabled?: boolean;
  addNewLabel?: string;
}

const BAND_DOT_COLORS: Record<SeverityBand, string> = {
  LOW: 'bg-[#16A34A]',
  MEDIUM: 'bg-[#EAB308]',
  HIGH: 'bg-[#EA580C]',
  CRITICAL: 'bg-[#DC2626]',
};

export const DynamicSelect: React.FC<DynamicSelectProps> = ({
  value,
  options,
  onChange,
  onAddNew,
  placeholder = 'Pilih opsi...',
  allowEmpty = false,
  emptyLabel = 'Tidak ada / Kosongkan',
  disabled = false,
  addNewLabel = '+ Tambah Pilihan Baru',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const selectedOption = options.find(
    (o) =>
      o.value.toLowerCase() === String(value || '').toLowerCase() ||
      o.label.toLowerCase() === String(value || '').toLowerCase()
  );

  const displayLabel = selectedOption
    ? selectedOption.label
    : value && String(value).trim() !== ''
      ? value
      : allowEmpty
        ? emptyLabel
        : placeholder;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className={`w-full text-xs text-left rounded-[4px] border py-2 px-3 bg-white flex items-center justify-between gap-2 transition-colors cursor-pointer disabled:opacity-50 ${
          isOpen
            ? 'border-[#9E2638] ring-1 ring-[#9E2638]'
            : 'border-[#E5E7EB] hover:border-[#D1D5DB]'
        }`}
      >
        <span className="flex items-center gap-2 truncate text-[#000000]">
          {selectedOption?.severityBand && (
            <span
              className={`w-2 h-2 rounded-[2px] shrink-0 ${BAND_DOT_COLORS[selectedOption.severityBand]}`}
            />
          )}
          <span className={!selectedOption && !value ? 'text-[#666666]' : 'text-[#000000]'}>
            {displayLabel}
          </span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-[#666666] shrink-0 transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          className="absolute z-40 mt-1 w-full bg-white border border-[#E5E7EB] rounded-[4px] shadow-md overflow-hidden"
        >
          <div className="max-h-52 overflow-y-auto py-1">
            {allowEmpty && (
              <button
                type="button"
                role="option"
                aria-selected={!value}
                onClick={() => {
                  onChange('');
                  setIsOpen(false);
                }}
                className={`w-full px-3 py-2 text-xs text-left flex items-center justify-between hover:bg-[#F7F8FA] transition-colors cursor-pointer ${
                  !value ? 'bg-[#F7F8FA] font-semibold text-[#000000]' : 'text-[#666666]'
                }`}
              >
                <span>{emptyLabel}</span>
                {!value && <Check className="w-3.5 h-3.5 text-[#9E2638]" />}
              </button>
            )}

            {options.map((opt) => {
              const isSelected =
                opt.value.toLowerCase() === String(value || '').toLowerCase() ||
                opt.label.toLowerCase() === String(value || '').toLowerCase();
              return (
                <button
                  key={opt.code || opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(opt.value);
                    setIsOpen(false);
                  }}
                  className={`w-full px-3 py-2 text-xs text-left flex items-center justify-between gap-2 hover:bg-[#F7F8FA] transition-colors cursor-pointer ${
                    isSelected ? 'bg-[#F8EDEF]/60 font-semibold text-[#9E2638]' : 'text-[#000000]'
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    {opt.severityBand && (
                      <span
                        className={`w-2 h-2 rounded-[2px] shrink-0 ${BAND_DOT_COLORS[opt.severityBand]}`}
                      />
                    )}
                    <span className="truncate">{opt.label}</span>
                  </span>
                  <span className="flex items-center gap-1.5 shrink-0">
                    {opt.severityBand && !opt.isSystem && (
                      <span className="text-[10px] font-medium text-[#666666] bg-[#F7F8FA] border border-[#E5E7EB] px-1.5 py-0.5 rounded-[4px]">
                        {opt.severityBand}
                      </span>
                    )}
                    {isSelected && <Check className="w-3.5 h-3.5 text-[#9E2638]" />}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="border-t border-[#E5E7EB] bg-[#F7F8FA]">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onAddNew();
              }}
              className="w-full px-3 py-2 text-xs font-semibold text-[#9E2638] hover:bg-[#F8EDEF] flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{addNewLabel.replace(/^\+\s*/, '')}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default DynamicSelect;
