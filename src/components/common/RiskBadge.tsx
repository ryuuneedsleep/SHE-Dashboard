import React from 'react';
import type { RiskLevel, SeverityBand } from '../../types/finding.ts';
import { ShieldAlert, AlertTriangle, AlertCircle, ShieldCheck } from 'lucide-react';

interface RiskBadgeProps {
  level: RiskLevel;
  label?: string;
  severityBand?: SeverityBand;
  size?: 'sm' | 'md';
}

function inferSeverityBand(level?: string, explicitBand?: SeverityBand): SeverityBand {
  if (explicitBand && ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].includes(explicitBand)) {
    return explicitBand;
  }
  const upper = String(level || 'LOW').trim().toUpperCase();
  if (upper === 'CRITICAL' || upper.includes('CRITICAL') || upper.includes('EXTREME')) return 'CRITICAL';
  if (upper === 'HIGH' || upper.includes('HIGH')) return 'HIGH';
  if (upper === 'MEDIUM' || upper.includes('MODERATE') || upper.includes('MEDIUM')) return 'MEDIUM';
  return 'LOW';
}

function formatRiskLabel(level?: string, customLabel?: string): string {
  if (customLabel && customLabel.trim()) return customLabel;
  if (!level) return 'Low';
  const upper = level.trim().toUpperCase();
  if (upper === 'LOW') return 'Low';
  if (upper === 'MEDIUM') return 'Medium';
  if (upper === 'HIGH') return 'High';
  if (upper === 'CRITICAL') return 'Critical';
  return level
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export const RiskBadge: React.FC<RiskBadgeProps> = ({
  level,
  label,
  severityBand,
  size = 'sm',
}) => {
  const bandConfigs: Record<
    SeverityBand,
    { bg: string; text: string; border: string; icon: React.ReactNode }
  > = {
    LOW: {
      bg: 'bg-[#F0FDF4]',
      text: 'text-[#15803D]',
      border: 'border-[#BBF7D0]',
      icon: <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A]" />,
    },
    MEDIUM: {
      bg: 'bg-[#FEFCE8]',
      text: 'text-[#854D0E]',
      border: 'border-[#FEF08A]',
      icon: <AlertCircle className="w-3.5 h-3.5 text-[#EAB308]" />,
    },
    HIGH: {
      bg: 'bg-[#FFF7ED]',
      text: 'text-[#9A3412]',
      border: 'border-[#FED7AA]',
      icon: <AlertTriangle className="w-3.5 h-3.5 text-[#EA580C]" />,
    },
    CRITICAL: {
      bg: 'bg-[#FEF2F2]',
      text: 'text-[#991B1B]',
      border: 'border-[#FECACA]',
      icon: <ShieldAlert className="w-3.5 h-3.5 text-[#DC2626]" />,
    },
  };

  const resolvedBand = inferSeverityBand(level, severityBand);
  const current = bandConfigs[resolvedBand] || bandConfigs.LOW;
  const displayLabel = formatRiskLabel(level, label);

  const sizeClasses =
    size === 'sm' ? 'text-[11px] px-2 py-0.5 gap-1 font-medium' : 'text-xs font-semibold px-2.5 py-1 gap-1.5';

  return (
    <span
      className={`inline-flex items-center rounded-[4px] border ${current.bg} ${current.text} ${current.border} ${sizeClasses}`}
    >
      {current.icon}
      <span>{displayLabel}</span>
    </span>
  );
};
