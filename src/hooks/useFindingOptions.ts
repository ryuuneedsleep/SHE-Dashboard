/**
 * SPLD SAFETY - Shared Dynamic Dropdown Options Hook
 * Ensures Create Finding, Edit Finding, and Filters share the same database-backed options
 */

import { useState, useEffect, useCallback } from 'react';
import { optionService } from '../services/optionService.ts';
import type {
  DynamicOptionItem,
  RiskLevelOptionItem,
  SeverityBand,
} from '../types/finding.ts';
import {
  FINDING_CATEGORY_OPTIONS,
  HAZARD_CATEGORY_OPTIONS,
  RISK_LEVEL_OPTIONS,
} from '../types/finding.ts';

const FALLBACK_CATEGORIES: DynamicOptionItem[] = FINDING_CATEGORY_OPTIONS.map((c, idx) => ({
  code: c.value,
  value: c.value,
  label: c.label,
  isSystem: true,
  sortOrder: idx + 1,
}));

const FALLBACK_HAZARDS: DynamicOptionItem[] = HAZARD_CATEGORY_OPTIONS.map((h, idx) => ({
  code: h.value,
  value: h.value,
  label: h.label,
  isSystem: true,
  sortOrder: idx + 1,
}));

const FALLBACK_RISKS: RiskLevelOptionItem[] = RISK_LEVEL_OPTIONS.map((r, idx) => ({
  code: r.value,
  value: r.value,
  label: r.label,
  severityBand: r.severityBand,
  isSystem: true,
  sortOrder: idx + 1,
}));

export function useFindingOptions() {
  const [findingCategories, setFindingCategories] = useState<DynamicOptionItem[]>(FALLBACK_CATEGORIES);
  const [hazardCategories, setHazardCategories] = useState<DynamicOptionItem[]>(FALLBACK_HAZARDS);
  const [riskLevels, setRiskLevels] = useState<RiskLevelOptionItem[]>(FALLBACK_RISKS);
  const [isLoadingOptions, setIsLoadingOptions] = useState(true);
  const [optionsError, setOptionsError] = useState<string | null>(null);

  const reloadOptions = useCallback(async () => {
    setIsLoadingOptions(true);
    setOptionsError(null);
    try {
      const data = await optionService.getOptions();
      if (data.findingCategories?.length > 0) {
        setFindingCategories(data.findingCategories);
      }
      if (data.hazardCategories?.length > 0) {
        setHazardCategories(data.hazardCategories);
      }
      if (data.riskLevels?.length > 0) {
        setRiskLevels(data.riskLevels);
      }
    } catch (err) {
      setOptionsError(err instanceof Error ? err.message : 'Gagal memuat opsi dropdown.');
    } finally {
      setIsLoadingOptions(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    optionService
      .getOptions()
      .then((data) => {
        if (!active) return;
        if (data.findingCategories?.length > 0) {
          setFindingCategories(data.findingCategories);
        }
        if (data.hazardCategories?.length > 0) {
          setHazardCategories(data.hazardCategories);
        }
        if (data.riskLevels?.length > 0) {
          setRiskLevels(data.riskLevels);
        }
        setOptionsError(null);
      })
      .catch((err) => {
        if (!active) return;
        setOptionsError(err instanceof Error ? err.message : 'Gagal memuat opsi dropdown.');
      })
      .finally(() => {
        if (active) setIsLoadingOptions(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const addFindingCategory = async (label: string): Promise<DynamicOptionItem> => {
    const created = await optionService.addFindingCategory(label);
    setFindingCategories((prev) => {
      if (prev.some((item) => item.code.toUpperCase() === created.code.toUpperCase())) return prev;
      return [...prev, created];
    });
    return created;
  };

  const addHazardCategory = async (label: string): Promise<DynamicOptionItem> => {
    const created = await optionService.addHazardCategory(label);
    setHazardCategories((prev) => {
      if (prev.some((item) => item.code.toUpperCase() === created.code.toUpperCase())) return prev;
      return [...prev, created];
    });
    return created;
  };

  const addRiskLevel = async (
    label: string,
    severityBand: SeverityBand
  ): Promise<RiskLevelOptionItem> => {
    const created = await optionService.addRiskLevel(label, severityBand);
    setRiskLevels((prev) => {
      if (prev.some((item) => item.code.toUpperCase() === created.code.toUpperCase())) return prev;
      return [...prev, created];
    });
    return created;
  };

  return {
    findingCategories,
    hazardCategories,
    riskLevels,
    isLoadingOptions,
    optionsError,
    reloadOptions,
    addFindingCategory,
    addHazardCategory,
    addRiskLevel,
  };
}
