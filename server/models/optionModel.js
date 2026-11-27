/**
 * SPLD SAFETY - Dynamic Options Model
 * Manages lookup options for Finding Category, Hazard Category, and Risk Level
 */

import { sql, isDatabaseConfigured } from '../config/database.js';

export const VALID_SEVERITY_BANDS = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

export const DEFAULT_FINDING_CATEGORIES = [
  { code: 'UNSAFE_CONDITION', label: 'Unsafe Condition', isSystem: true, sortOrder: 1 },
  { code: 'UNSAFE_ACTION', label: 'Unsafe Action', isSystem: true, sortOrder: 2 },
  { code: 'IMPROVEMENT_OPPORTUNITY', label: 'Improvement Opportunity', isSystem: true, sortOrder: 3 },
];

export const DEFAULT_HAZARD_CATEGORIES = [
  { code: 'PHYSICAL', label: 'Physical', isSystem: true, sortOrder: 1 },
  { code: 'CHEMICAL', label: 'Chemical', isSystem: true, sortOrder: 2 },
  { code: 'BIOLOGICAL', label: 'Biological', isSystem: true, sortOrder: 3 },
  { code: 'ERGONOMIC', label: 'Ergonomic', isSystem: true, sortOrder: 4 },
  { code: 'ENVIRONMENTAL', label: 'Environmental', isSystem: true, sortOrder: 5 },
];

export const DEFAULT_RISK_LEVELS = [
  { code: 'LOW', label: 'Low', severityBand: 'LOW', isSystem: true, sortOrder: 1 },
  { code: 'MEDIUM', label: 'Medium', severityBand: 'MEDIUM', isSystem: true, sortOrder: 2 },
  { code: 'HIGH', label: 'High', severityBand: 'HIGH', isSystem: true, sortOrder: 3 },
  { code: 'CRITICAL', label: 'Critical', severityBand: 'CRITICAL', isSystem: true, sortOrder: 4 },
];

const CANONICAL_CATEGORY_ALIASES = {
  'unsafe condition': 'UNSAFE_CONDITION',
  'unsafe_condition': 'UNSAFE_CONDITION',
  'unsafe action': 'UNSAFE_ACTION',
  'unsafe_action': 'UNSAFE_ACTION',
  'improvement opportunity': 'IMPROVEMENT_OPPORTUNITY',
  'improvement_opportunity': 'IMPROVEMENT_OPPORTUNITY',
};

const CANONICAL_HAZARD_ALIASES = {
  'physical': 'PHYSICAL',
  'chemical': 'CHEMICAL',
  'biological': 'BIOLOGICAL',
  'ergonomic': 'ERGONOMIC',
  'environmental': 'ENVIRONMENTAL',
};

const CANONICAL_RISK_ALIASES = {
  'low': { code: 'LOW', label: 'Low', severityBand: 'LOW' },
  'medium': { code: 'MEDIUM', label: 'Medium', severityBand: 'MEDIUM' },
  'high': { code: 'HIGH', label: 'High', severityBand: 'HIGH' },
  'critical': { code: 'CRITICAL', label: 'Critical', severityBand: 'CRITICAL' },
};

/**
 * Generate a stable, uppercase underscore-separated code from a display label
 * @param {string} label
 * @returns {string|null}
 */
export function normalizeOptionCode(label) {
  if (!label || typeof label !== 'string') return null;
  const code = label
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 50)
    .replace(/_+$/g, '');
  return code.length > 0 ? code : null;
}

function formatOptionRow(row, includeSeverity = false) {
  const base = {
    id: row.id,
    code: row.code,
    value: row.code,
    label: row.label,
    isSystem: Boolean(row.is_system),
    isActive: row.is_active !== false,
    sortOrder: row.sort_order ?? 100,
    createdAt: row.created_at,
  };
  if (includeSeverity) {
    base.severityBand = row.severity_band;
  }
  return base;
}

export const optionModel = {
  /**
   * Fetch all active dropdown options across all 3 lookup tables
   */
  async getAllOptions() {
    if (!isDatabaseConfigured()) {
      return {
        findingCategories: DEFAULT_FINDING_CATEGORIES.map((o) => ({
          ...o,
          value: o.code,
          isActive: true,
        })),
        hazardCategories: DEFAULT_HAZARD_CATEGORIES.map((o) => ({
          ...o,
          value: o.code,
          isActive: true,
        })),
        riskLevels: DEFAULT_RISK_LEVELS.map((o) => ({
          ...o,
          value: o.code,
          isActive: true,
        })),
      };
    }
    try {
      const [catRows, hazRows, riskRows] = await Promise.all([
        sql.query(
          `SELECT id, code, label, is_system, is_active, sort_order, created_at
           FROM finding_category_options
           WHERE is_active = TRUE
           ORDER BY sort_order ASC, created_at ASC, label ASC;`
        ),
        sql.query(
          `SELECT id, code, label, is_system, is_active, sort_order, created_at
           FROM hazard_category_options
           WHERE is_active = TRUE
           ORDER BY sort_order ASC, created_at ASC, label ASC;`
        ),
        sql.query(
          `SELECT id, code, label, severity_band, is_system, is_active, sort_order, created_at
           FROM risk_level_options
           WHERE is_active = TRUE
           ORDER BY sort_order ASC, created_at ASC, label ASC;`
        ),
      ]);

      return {
        findingCategories: catRows.map((r) => formatOptionRow(r, false)),
        hazardCategories: hazRows.map((r) => formatOptionRow(r, false)),
        riskLevels: riskRows.map((r) => formatOptionRow(r, true)),
      };
    } catch (err) {
      if (err?.message?.includes('does not exist') || err?.code === '42P01') {
        return {
          findingCategories: DEFAULT_FINDING_CATEGORIES.map((o) => ({ ...o, value: o.code, isActive: true })),
          hazardCategories: DEFAULT_HAZARD_CATEGORIES.map((o) => ({ ...o, value: o.code, isActive: true })),
          riskLevels: DEFAULT_RISK_LEVELS.map((o) => ({ ...o, value: o.code, isActive: true })),
        };
      }
      throw err;
    }
  },

  /**
   * Add a new Finding Category option (rejects case-insensitive duplicates)
   */
  async addFindingCategory({ label, adminId = null }) {
    const cleanLabel = label.trim().replace(/\s+/g, ' ');
    const code = normalizeOptionCode(cleanLabel);

    if (!code) {
      const err = new Error('Nama kategori temuan harus mengandung huruf atau angka.');
      err.code = 'VALIDATION_ERROR';
      err.statusCode = 400;
      throw err;
    }

    const existing = await sql.query(
      `SELECT id, code, label
       FROM finding_category_options
       WHERE LOWER(label) = LOWER($1) OR LOWER(code) = LOWER($2)
       LIMIT 1;`,
      [cleanLabel, code]
    );

    if (existing.length > 0) {
      const err = new Error(`Kategori temuan "${existing[0].label}" sudah tersedia.`);
      err.code = 'DUPLICATE_OPTION';
      err.statusCode = 409;
      throw err;
    }

    const rows = await sql.query(
      `INSERT INTO finding_category_options (code, label, is_system, is_active, sort_order, created_by_admin_id)
       VALUES ($1, $2, FALSE, TRUE, 100, $3)
       RETURNING id, code, label, is_system, is_active, sort_order, created_at;`,
      [code, cleanLabel, adminId]
    );

    return formatOptionRow(rows[0], false);
  },

  /**
   * Add a new Hazard Category option (rejects case-insensitive duplicates)
   */
  async addHazardCategory({ label, adminId = null }) {
    const cleanLabel = label.trim().replace(/\s+/g, ' ');
    const code = normalizeOptionCode(cleanLabel);

    if (!code) {
      const err = new Error('Nama kategori bahaya harus mengandung huruf atau angka.');
      err.code = 'VALIDATION_ERROR';
      err.statusCode = 400;
      throw err;
    }

    const existing = await sql.query(
      `SELECT id, code, label
       FROM hazard_category_options
       WHERE LOWER(label) = LOWER($1) OR LOWER(code) = LOWER($2)
       LIMIT 1;`,
      [cleanLabel, code]
    );

    if (existing.length > 0) {
      const err = new Error(`Kategori bahaya "${existing[0].label}" sudah tersedia.`);
      err.code = 'DUPLICATE_OPTION';
      err.statusCode = 409;
      throw err;
    }

    const rows = await sql.query(
      `INSERT INTO hazard_category_options (code, label, is_system, is_active, sort_order, created_by_admin_id)
       VALUES ($1, $2, FALSE, TRUE, 100, $3)
       RETURNING id, code, label, is_system, is_active, sort_order, created_at;`,
      [code, cleanLabel, adminId]
    );

    return formatOptionRow(rows[0], false);
  },

  /**
   * Add a new Risk Level option mapped to a valid severity_band
   */
  async addRiskLevel({ label, severityBand, adminId = null }) {
    const cleanLabel = label.trim().replace(/\s+/g, ' ');
    const cleanBand = String(severityBand || '').trim().toUpperCase();

    if (!VALID_SEVERITY_BANDS.includes(cleanBand)) {
      const err = new Error('Severity band wajib dipilih (LOW, MEDIUM, HIGH, atau CRITICAL).');
      err.code = 'INVALID_SEVERITY_BAND';
      err.statusCode = 400;
      throw err;
    }

    const code = normalizeOptionCode(cleanLabel);
    if (!code) {
      const err = new Error('Nama tingkat risiko harus mengandung huruf atau angka.');
      err.code = 'VALIDATION_ERROR';
      err.statusCode = 400;
      throw err;
    }

    const existing = await sql.query(
      `SELECT id, code, label
       FROM risk_level_options
       WHERE LOWER(label) = LOWER($1) OR LOWER(code) = LOWER($2)
       LIMIT 1;`,
      [cleanLabel, code]
    );

    if (existing.length > 0) {
      const err = new Error(`Tingkat risiko "${existing[0].label}" sudah tersedia.`);
      err.code = 'DUPLICATE_OPTION';
      err.statusCode = 409;
      throw err;
    }

    const rows = await sql.query(
      `INSERT INTO risk_level_options (code, label, severity_band, is_system, is_active, sort_order, created_by_admin_id)
       VALUES ($1, $2, $3, FALSE, TRUE, 100, $4)
       RETURNING id, code, label, severity_band, is_system, is_active, sort_order, created_at;`,
      [code, cleanLabel, cleanBand, adminId]
    );

    return formatOptionRow(rows[0], true);
  },

  /**
   * Resolve finding category input (canonical code, label, or custom DB option) -> stable code
   */
  async resolveFindingCategory(raw) {
    if (!raw || typeof raw !== 'string') return null;
    const clean = raw.trim();
    if (!clean) return null;

    const canonical = CANONICAL_CATEGORY_ALIASES[clean.toLowerCase()];
    if (canonical) return canonical;

    if (!isDatabaseConfigured()) return null;

    const rows = await sql.query(
      `SELECT code
       FROM finding_category_options
       WHERE is_active = TRUE AND (LOWER(code) = LOWER($1) OR LOWER(label) = LOWER($1))
       LIMIT 1;`,
      [clean]
    );
    return rows[0]?.code || null;
  },

  /**
   * Resolve hazard category input -> stable code
   */
  async resolveHazardCategory(raw) {
    if (!raw || typeof raw !== 'string') return null;
    const clean = raw.trim();
    if (!clean) return null;

    const canonical = CANONICAL_HAZARD_ALIASES[clean.toLowerCase()];
    if (canonical) return canonical;

    if (!isDatabaseConfigured()) return null;

    const rows = await sql.query(
      `SELECT code
       FROM hazard_category_options
       WHERE is_active = TRUE AND (LOWER(code) = LOWER($1) OR LOWER(label) = LOWER($1))
       LIMIT 1;`,
      [clean]
    );
    return rows[0]?.code || null;
  },

  /**
   * Resolve risk level input -> { code, label, severityBand }
   */
  async resolveRiskLevel(raw) {
    if (!raw || typeof raw !== 'string') return null;
    const clean = raw.trim();
    if (!clean) return null;

    const canonical = CANONICAL_RISK_ALIASES[clean.toLowerCase()];
    if (canonical) return canonical;

    if (!isDatabaseConfigured()) return null;

    const rows = await sql.query(
      `SELECT code, label, severity_band
       FROM risk_level_options
       WHERE is_active = TRUE AND (LOWER(code) = LOWER($1) OR LOWER(label) = LOWER($1))
       LIMIT 1;`,
      [clean]
    );
    if (!rows[0]) return null;
    return {
      code: rows[0].code,
      label: rows[0].label,
      severityBand: rows[0].severity_band,
    };
  },
};

export default optionModel;
