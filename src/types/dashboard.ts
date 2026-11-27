/**
 * SPLD SAFETY - Final Project Refactoring
 * Universal Administrator & Sanitized Guest Dashboard Types
 */

import type {
  FindingRecord,
  FindingCategory,
  FindingStatus,
  RiskLevel,
  DepartmentOption,
  SeverityBand,
} from './finding.ts';

export interface DashboardKPIs {
  totalFindings: number;
  openFindings: number;
  inProgressFindings: number;
  closedFindings: number;
  highRiskFindings: number; // All risk levels with severity_band HIGH + CRITICAL
}

export interface MonthlyTrendData {
  month: string; // e.g. "Mei 2026"
  count: number;
  openCount: number;
  closedCount: number;
}

export interface RiskDistributionData {
  level: RiskLevel;
  rawLevel?: string;
  severityBand?: SeverityBand;
  count: number;
  percentage: number;
  color: string;
}

export interface CategoryDistributionData {
  category: FindingCategory;
  rawCategory?: string;
  count: number;
  percentage: number;
  color: string;
}

export interface GuestRecentFinding {
  referenceNo: string;
  findingCategory: string;
  findingCategoryLabel?: string;
  status: FindingStatus;
  riskLevel: string;
  riskLevelLabel?: string;
  severityBand?: SeverityBand;
  findingDate: string;
}

export interface DashboardData {
  kpis: DashboardKPIs;
  monthlyTrend: MonthlyTrendData[];
  riskDistribution: RiskDistributionData[];
  categoryDistribution: CategoryDistributionData[];
  recentFindings: FindingRecord[];
}

export interface GuestDashboardData {
  kpis: DashboardKPIs;
  monthlyTrend: MonthlyTrendData[];
  riskDistribution: RiskDistributionData[];
  categoryDistribution: CategoryDistributionData[];
  recentFindings: GuestRecentFinding[];
}

export interface DashboardFilters {
  startDate?: string;
  endDate?: string;
  department?: DepartmentOption | 'ALL';
  operationalArea?: string | 'ALL';
}
