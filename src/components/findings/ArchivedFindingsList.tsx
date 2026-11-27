import React from 'react';
import type { FindingRecord } from '../../types/finding.ts';
import { StatusBadge } from '../common/StatusBadge.tsx';
import { RiskBadge } from '../common/RiskBadge.tsx';
import { Calendar, Archive, RotateCcw } from 'lucide-react';

interface ArchivedFindingsListProps {
  findings: FindingRecord[];
  onRestoreClick: (finding: FindingRecord) => void;
}

function formatArchiveDateTime(value?: string | null): string {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const ArchivedFindingsList: React.FC<ArchivedFindingsListProps> = ({
  findings,
  onRestoreClick,
}) => {
  return (
    <div className="space-y-3">
      {findings.map((item) => (
        <div
          key={item.id}
          className="bg-white rounded-[6px] border border-[#E5E7EB] shadow-xs p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="font-mono text-xs font-bold text-[#9E2638] bg-[#F8EDEF] px-2 py-0.5 rounded-[4px] border border-[#F8EDEF]">
                {item.referenceNo}
              </span>
              <StatusBadge status={item.status} size="sm" />
              <RiskBadge
                level={item.riskLevel}
                label={item.riskLevelLabel}
                severityBand={item.riskSeverityBand}
                size="sm"
              />
              <span className="text-[11px] font-medium text-[#333333] bg-[#F7F8FA] border border-[#E5E7EB] px-2 py-0.5 rounded-[4px]">
                {item.findingCategoryLabel || item.findingCategory}
              </span>
            </div>

            <h3 className="text-sm font-bold text-[#000000] line-clamp-1">
              {item.title}
            </h3>
            <p className="text-xs text-[#666666] line-clamp-2 mt-1">
              {item.description}
            </p>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-[11px] text-[#666666]">
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-[#666666]" />
                Tanggal Laporan: <strong className="text-[#333333] font-medium">{item.findingDate}</strong>
              </span>
              <span className="flex items-center gap-1">
                <Archive className="w-3.5 h-3.5 text-[#666666]" />
                Diarsipkan: <strong className="text-[#333333] font-medium">{formatArchiveDateTime(item.archivedAt)}</strong>
              </span>
            </div>
          </div>

          <div className="flex items-center sm:self-center border-t sm:border-t-0 pt-2.5 sm:pt-0 border-[#E5E7EB] shrink-0">
            <button
              type="button"
              onClick={() => onRestoreClick(item)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[4px] border border-[#9E2638] text-[#9E2638] bg-white hover:bg-[#F8EDEF] text-xs font-semibold transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restore</span>
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};

export default ArchivedFindingsList;
