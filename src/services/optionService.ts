/**
 * SPLD SAFETY - Dynamic Dropdown Options Service
 * Fetches and adds options for Finding Categories, Hazard Categories, and Risk Levels
 */

import type {
  DynamicOptionsData,
  DynamicOptionItem,
  RiskLevelOptionItem,
  SeverityBand,
} from '../types/finding.ts';

export const optionService = {
  /**
   * Fetch all active dynamic dropdown options from Express / Neon backend
   */
  async getOptions(): Promise<DynamicOptionsData> {
    const res = await fetch('/api/v1/options', {
      method: 'GET',
      headers: { Accept: 'application/json' },
      credentials: 'include',
    });

    const payload = await res.json();
    if (!res.ok || !payload.success || !payload.data) {
      throw new Error(payload.message || 'Gagal memuat opsi pilihan dari server.');
    }

    return payload.data;
  },

  /**
   * Add a new Finding Category option
   */
  async addFindingCategory(label: string): Promise<DynamicOptionItem> {
    const res = await fetch('/api/v1/options/finding-categories', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ label: label.trim() }),
    });

    const payload = await res.json();
    if (!res.ok || !payload.success || !payload.data) {
      throw new Error(payload.message || 'Gagal menambahkan kategori temuan baru.');
    }

    return payload.data;
  },

  /**
   * Add a new Hazard Category option
   */
  async addHazardCategory(label: string): Promise<DynamicOptionItem> {
    const res = await fetch('/api/v1/options/hazard-categories', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ label: label.trim() }),
    });

    const payload = await res.json();
    if (!res.ok || !payload.success || !payload.data) {
      throw new Error(payload.message || 'Gagal menambahkan kategori bahaya baru.');
    }

    return payload.data;
  },

  /**
   * Add a new Risk Level option mapped to a severity_band
   */
  async addRiskLevel(label: string, severityBand: SeverityBand): Promise<RiskLevelOptionItem> {
    const res = await fetch('/api/v1/options/risk-levels', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ label: label.trim(), severityBand }),
    });

    const payload = await res.json();
    if (!res.ok || !payload.success || !payload.data) {
      throw new Error(payload.message || 'Gagal menambahkan tingkat risiko baru.');
    }

    return payload.data;
  },
};

export default optionService;
