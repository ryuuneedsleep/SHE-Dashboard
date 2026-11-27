import React from 'react';
import { RefreshCw, LogOut, Eye } from 'lucide-react';

interface DashboardHeaderProps {
  lastUpdated: string;
  isRefreshing: boolean;
  onRefresh: () => void;
  isGuest?: boolean;
  onExitGuest?: () => void;
}

export const DashboardHeader: React.FC<DashboardHeaderProps> = ({
  lastUpdated,
  isRefreshing,
  onRefresh,
  isGuest = false,
  onExitGuest,
}) => {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[#E5E7EB]">
      <div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-xl sm:text-2xl font-bold text-[#000000] tracking-tight">
            Safety Dashboard
          </h1>
          {isGuest && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] bg-[#F8EDEF] text-[#9E2638] text-[11px] font-semibold">
              <Eye className="w-3 h-3" />
              <span>Guest Mode (Read-Only)</span>
            </span>
          )}
        </div>
        <p className="text-xs text-[#666666] mt-0.5">
          Monitoring metrik K3 terpadu &bull; Terakhir diperbarui: {lastUpdated}
        </p>
      </div>

      <div className="flex items-center gap-2 self-start sm:self-auto">
        <button
          type="button"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="px-3 py-1.5 rounded-[4px] border border-[#E5E7EB] bg-white hover:bg-[#F7F8FA] text-[#333333] text-xs font-medium flex items-center gap-1.5 shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
          title="Segarkan data dashboard"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#9E2638]' : 'text-[#666666]'}`}
          />
          <span>{isRefreshing ? 'Memperbarui...' : 'Segarkan'}</span>
        </button>

        {isGuest && onExitGuest && (
          <button
            type="button"
            onClick={onExitGuest}
            className="px-3 py-1.5 rounded-[4px] border border-[#E5E7EB] bg-white hover:bg-[#F8EDEF] text-[#333333] hover:text-[#9E2638] text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar dari Guest Mode</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default DashboardHeader;
