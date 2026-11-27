/**
 * SPLD SAFETY - Dashboard Model
 * Database aggregation engine for Administrator & Sanitized Guest K3 Analytics
 */

import { sql } from '../config/database.js';
import {
  formatFindingRecord,
  formatDateOnly,
  formatFallbackLabel,
  inferFallbackSeverityBand,
} from './findingModel.js';
import {
  DEFAULT_FINDING_CATEGORIES,
  DEFAULT_RISK_LEVELS,
} from './optionModel.js';

const SEVERITY_BAND_COLORS = {
  LOW: '#16A34A',
  MEDIUM: '#EAB308',
  HIGH: '#EA580C',
  CRITICAL: '#DC2626',
};

const CANONICAL_CATEGORY_COLORS = {
  UNSAFE_CONDITION: '#DC2626',
  UNSAFE_ACTION: '#EA580C',
  IMPROVEMENT_OPPORTUNITY: '#2563EB',
};

const DYNAMIC_CATEGORY_PALETTE = [
  '#9E2638',
  '#0D9488',
  '#7C3AED',
  '#0284C7',
  '#D97706',
  '#4F46E5',
];

function buildFilterClause({ department = '', operational_area = '', from_date = '', to_date = '' }) {
  const conditions = ['f.archived_at IS NULL'];
  const params = [];

  if (department && department !== 'ALL') {
    params.push(department.trim());
    conditions.push(`f.reporter_department = $${params.length}`);
  }

  if (operational_area && operational_area !== 'ALL') {
    params.push(operational_area.trim());
    conditions.push(`f.operational_area = $${params.length}`);
  }

  if (from_date) {
    params.push(from_date);
    conditions.push(`f.finding_date >= $${params.length}`);
  }

  if (to_date) {
    params.push(to_date);
    conditions.push(`f.finding_date <= $${params.length}`);
  }

  return {
    whereClause: `WHERE ${conditions.join(' AND ')}`,
    params,
  };
}

/**
 * Shared aggregation engine (KPIs, risk distribution, category distribution, 12-month trend)
 * Supports dynamic options from lookup tables and severity_band-based High Risk KPI calculation.
 */
async function computeDashboardAggregations(whereClause, params) {
  // 1. KPI Cards Aggregation (High Risk includes all risk options with severity_band HIGH or CRITICAL)
  const kpiSql = `
    SELECT
      COUNT(*)::int AS total_findings,
      COUNT(*) FILTER (WHERE f.status = 'OPEN')::int AS open_findings,
      COUNT(*) FILTER (WHERE f.status = 'IN_PROGRESS')::int AS in_progress_findings,
      COUNT(*) FILTER (WHERE f.status = 'CLOSED')::int AS closed_findings,
      COUNT(*) FILTER (
        WHERE COALESCE(
          rlo.severity_band,
          CASE
            WHEN UPPER(f.risk_level) IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL') THEN UPPER(f.risk_level)
            ELSE 'LOW'
          END
        ) IN ('HIGH', 'CRITICAL')
      )::int AS high_risk_findings
    FROM findings f
    LEFT JOIN risk_level_options rlo ON LOWER(rlo.code) = LOWER(f.risk_level)
    ${whereClause};
  `;
  const kpiRows = await sql.query(kpiSql, params);
  const kpiRow = kpiRows[0] || {};
  const totalCount = kpiRow.total_findings || 0;

  const kpis = {
    totalFindings: totalCount,
    openFindings: kpiRow.open_findings || 0,
    inProgressFindings: kpiRow.in_progress_findings || 0,
    closedFindings: kpiRow.closed_findings || 0,
    highRiskFindings: kpiRow.high_risk_findings || 0,
  };

  // 2. Risk Level Distribution (Dynamic options + severity_band color mapping)
  const riskSql = `
    SELECT
      f.risk_level,
      MAX(rlo.label) AS label,
      MAX(rlo.severity_band) AS severity_band,
      COUNT(*)::int AS count
    FROM findings f
    LEFT JOIN risk_level_options rlo ON LOWER(rlo.code) = LOWER(f.risk_level)
    ${whereClause}
    GROUP BY f.risk_level;
  `;

  const [riskRows, activeRiskOptionsRows, catRows, activeCategoryOptionsRows] = await Promise.all([
    sql.query(riskSql, params),
    sql.query(
      `SELECT code, label, severity_band
       FROM risk_level_options
       WHERE is_active = TRUE
       ORDER BY sort_order ASC, created_at ASC, label ASC;`
    ).catch(() => []),
    sql.query(
      `SELECT
         f.finding_category,
         MAX(fco.label) AS label,
         COUNT(*)::int AS count
       FROM findings f
       LEFT JOIN finding_category_options fco ON LOWER(fco.code) = LOWER(f.finding_category)
       ${whereClause}
       GROUP BY f.finding_category;`,
      params
    ),
    sql.query(
      `SELECT code, label
       FROM finding_category_options
       WHERE is_active = TRUE
       ORDER BY sort_order ASC, created_at ASC, label ASC;`
    ).catch(() => []),
  ]);

  // Merge active risk options with any historical risk levels present in findings
  const riskCountMap = new Map();
  riskRows.forEach((r) => {
    const code = String(r.risk_level || '').toUpperCase();
    riskCountMap.set(code, {
      code: r.risk_level,
      label: r.label || formatFallbackLabel(r.risk_level),
      severityBand: r.severity_band || inferFallbackSeverityBand(r.risk_level),
      count: r.count || 0,
    });
  });

  const baseRiskList =
    activeRiskOptionsRows.length > 0
      ? activeRiskOptionsRows
      : DEFAULT_RISK_LEVELS.map((r) => ({
          code: r.code,
          label: r.label,
          severity_band: r.severityBand,
        }));

  const seenRiskCodes = new Set();
  const riskDistribution = [];

  for (const opt of baseRiskList) {
    const key = String(opt.code).toUpperCase();
    seenRiskCodes.add(key);
    const matched = riskCountMap.get(key);
    const count = matched ? matched.count : 0;
    const band = String(opt.severity_band || inferFallbackSeverityBand(opt.code)).toUpperCase();
    const percentage = totalCount > 0 ? Math.round((count / totalCount) * 100) : 0;
    riskDistribution.push({
      level: opt.label,
      rawLevel: opt.code,
      severityBand: band,
      count,
      percentage,
      color: SEVERITY_BAND_COLORS[band] || '#666666',
    });
  }

  for (const [key, item] of riskCountMap.entries()) {
    if (!seenRiskCodes.has(key) && item.count > 0) {
      const band = String(item.severityBand).toUpperCase();
      const percentage = totalCount > 0 ? Math.round((item.count / totalCount) * 100) : 0;
      riskDistribution.push({
        level: item.label,
        rawLevel: item.code,
        severityBand: band,
        count: item.count,
        percentage,
        color: SEVERITY_BAND_COLORS[band] || '#666666',
      });
    }
  }

  // 3. Finding Category Distribution (Dynamic categories supported)
  const catCountMap = new Map();
  catRows.forEach((c) => {
    const key = String(c.finding_category || '').toUpperCase();
    catCountMap.set(key, {
      code: c.finding_category,
      label: c.label || formatFallbackLabel(c.finding_category),
      count: c.count || 0,
    });
  });

  const baseCategoryList =
    activeCategoryOptionsRows.length > 0
      ? activeCategoryOptionsRows
      : DEFAULT_FINDING_CATEGORIES.map((c) => ({ code: c.code, label: c.label }));

  const seenCatCodes = new Set();
  const categoryDistribution = [];
  let dynamicColorIdx = 0;

  const getCategoryColor = (code) => {
    const upper = String(code || '').toUpperCase();
    if (CANONICAL_CATEGORY_COLORS[upper]) return CANONICAL_CATEGORY_COLORS[upper];
    const color = DYNAMIC_CATEGORY_PALETTE[dynamicColorIdx % DYNAMIC_CATEGORY_PALETTE.length];
    dynamicColorIdx++;
    return color;
  };

  for (const opt of baseCategoryList) {
    const key = String(opt.code).toUpperCase();
    seenCatCodes.add(key);
    const matched = catCountMap.get(key);
    const count = matched ? matched.count : 0;
    const percentage = totalCount > 0 ? Math.round((count / totalCount) * 100) : 0;
    categoryDistribution.push({
      category: opt.label,
      rawCategory: opt.code,
      count,
      percentage,
      color: getCategoryColor(opt.code),
    });
  }

  for (const [key, item] of catCountMap.entries()) {
    if (!seenCatCodes.has(key) && item.count > 0) {
      const percentage = totalCount > 0 ? Math.round((item.count / totalCount) * 100) : 0;
      categoryDistribution.push({
        category: item.label,
        rawCategory: item.code,
        count: item.count,
        percentage,
        color: getCategoryColor(item.code),
      });
    }
  }

  // 4. Monthly Trend (12 Months series)
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const now = new Date();
  const months = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const y = d.getFullYear();
    const m = d.getMonth();
    const ymKey = `${y}-${String(m + 1).padStart(2, '0')}`;
    months.push({
      key: ymKey,
      month: `${monthNames[m]} ${y}`,
    });
  }

  const trendSql = `
    SELECT
      TO_CHAR(f.finding_date, 'YYYY-MM') AS month_key,
      COUNT(*)::int AS count,
      COUNT(*) FILTER (WHERE f.status = 'OPEN')::int AS open_count,
      COUNT(*) FILTER (WHERE f.status = 'CLOSED')::int AS closed_count
    FROM findings f
    ${whereClause}
    GROUP BY TO_CHAR(f.finding_date, 'YYYY-MM');
  `;
  const trendRows = await sql.query(trendSql, params);
  const trendMap = {};
  trendRows.forEach((tr) => {
    trendMap[tr.month_key] = tr;
  });

  const monthlyTrend = months.map((m) => {
    const row = trendMap[m.key];
    return {
      month: m.month,
      count: row?.count || 0,
      openCount: row?.open_count || 0,
      closedCount: row?.closed_count || 0,
    };
  });

  return {
    kpis,
    monthlyTrend,
    riskDistribution,
    categoryDistribution,
  };
}

/**
 * Strictly sanitize a recent finding row for Guest Mode (allowlist only non-sensitive summary fields)
 */
export function sanitizeGuestRecentFinding(row) {
  return {
    referenceNo: row.reference_no,
    findingCategory: row.finding_category,
    findingCategoryLabel: row.finding_category_label || formatFallbackLabel(row.finding_category),
    status: row.status,
    riskLevel: row.risk_level,
    riskLevelLabel: row.risk_level_label || formatFallbackLabel(row.risk_level),
    severityBand: row.risk_severity_band || inferFallbackSeverityBand(row.risk_level),
    findingDate: formatDateOnly(row.finding_date),
  };
}

export const dashboardModel = {
  /**
   * Aggregate complete dashboard metrics for authenticated Administrator
   */
  async getDashboardData({
    department = '',
    operational_area = '',
    operationalArea = '',
    from_date = '',
    to_date = '',
    startDate = '',
    endDate = '',
  } = {}) {
    const { whereClause, params } = buildFilterClause({
      department,
      operational_area: operational_area || operationalArea,
      from_date: from_date || startDate,
      to_date: to_date || endDate,
    });

    const aggregations = await computeDashboardAggregations(whereClause, params);

    // 5. Recent Findings (top 5 matching active filters)
    const recentSql = `
      SELECT f.*,
             fco.label AS finding_category_label,
             hco.label AS hazard_category_label,
             rlo.label AS risk_level_label,
             rlo.severity_band AS risk_severity_band
      FROM findings f
      LEFT JOIN finding_category_options fco ON LOWER(fco.code) = LOWER(f.finding_category)
      LEFT JOIN hazard_category_options hco ON LOWER(hco.code) = LOWER(f.hazard_category)
      LEFT JOIN risk_level_options rlo ON LOWER(rlo.code) = LOWER(f.risk_level)
      ${whereClause}
      ORDER BY f.finding_date DESC, f.created_at DESC
      LIMIT 5;
    `;
    const recentRows = await sql.query(recentSql, params);
    const recentFindings = recentRows.map(formatFindingRecord);

    return {
      ...aggregations,
      recentFindings,
    };
  },

  /**
   * Aggregate read-only sanitized Dashboard summary for Guest Mode.
   * Strictly omits department/area filters, PII, titles, descriptions, locations, and evidence.
   */
  async getGuestDashboardData({ from_date = '', to_date = '', startDate = '', endDate = '' } = {}) {
    const { whereClause, params } = buildFilterClause({
      department: '',
      operational_area: '',
      from_date: from_date || startDate,
      to_date: to_date || endDate,
    });

    const aggregations = await computeDashboardAggregations(whereClause, params);

    // Strictly query ONLY allowlisted non-sensitive columns for Guest Recent Findings
    const guestRecentSql = `
      SELECT
        f.reference_no,
        f.finding_category,
        fco.label AS finding_category_label,
        f.status,
        f.risk_level,
        rlo.label AS risk_level_label,
        rlo.severity_band AS risk_severity_band,
        f.finding_date
      FROM findings f
      LEFT JOIN finding_category_options fco ON LOWER(fco.code) = LOWER(f.finding_category)
      LEFT JOIN risk_level_options rlo ON LOWER(rlo.code) = LOWER(f.risk_level)
      ${whereClause}
      ORDER BY f.finding_date DESC, f.created_at DESC
      LIMIT 5;
    `;
    const recentRows = await sql.query(guestRecentSql, params);
    const recentFindings = recentRows.map(sanitizeGuestRecentFinding);

    return {
      ...aggregations,
      recentFindings,
    };
  },
};

export default dashboardModel;
