/**
 * SPLD SAFETY - Dynamic Options Controller
 * Handles retrieval and Administrator-managed creation of dropdown options
 */

import { optionModel, VALID_SEVERITY_BANDS } from '../models/optionModel.js';

const MIN_OPTION_LENGTH = 2;
const MAX_OPTION_LENGTH = 60;

function validateLabel(rawLabel, fieldName) {
  if (!rawLabel || typeof rawLabel !== 'string') {
    return { valid: false, message: `Nama ${fieldName} wajib diisi.` };
  }
  const trimmed = rawLabel.trim().replace(/\s+/g, ' ');
  if (trimmed.length < MIN_OPTION_LENGTH) {
    return { valid: false, message: `Nama ${fieldName} minimal ${MIN_OPTION_LENGTH} karakter.` };
  }
  if (trimmed.length > MAX_OPTION_LENGTH) {
    return { valid: false, message: `Nama ${fieldName} maksimal ${MAX_OPTION_LENGTH} karakter.` };
  }
  if (!/[a-zA-Z0-9]/.test(trimmed)) {
    return { valid: false, message: `Nama ${fieldName} harus mengandung huruf atau angka.` };
  }
  return { valid: true, value: trimmed };
}

export const optionController = {
  /**
   * GET /api/v1/options
   * Retrieve all active options for Finding Categories, Hazard Categories, and Risk Levels
   */
  async getOptions(req, res, next) {
    try {
      const options = await optionModel.getAllOptions();
      return res.status(200).json({
        success: true,
        message: 'Daftar opsi dropdown berhasil diambil.',
        data: options,
      });
    } catch (err) {
      return next(err);
    }
  },

  /**
   * POST /api/v1/options/finding-categories
   */
  async createFindingCategory(req, res, next) {
    try {
      const { label } = req.body || {};
      const check = validateLabel(label, 'kategori temuan');
      if (!check.valid) {
        return res.status(400).json({
          success: false,
          code: 'VALIDATION_ERROR',
          message: check.message,
        });
      }

      const created = await optionModel.addFindingCategory({
        label: check.value,
        adminId: req.user?.id || null,
      });

      return res.status(201).json({
        success: true,
        message: `Kategori temuan "${created.label}" berhasil ditambahkan.`,
        data: created,
      });
    } catch (err) {
      if (err.statusCode === 409 || err.code === 'DUPLICATE_OPTION') {
        return res.status(409).json({
          success: false,
          code: 'DUPLICATE_OPTION',
          message: err.message,
        });
      }
      if (err.statusCode === 400 || err.code === 'VALIDATION_ERROR') {
        return res.status(400).json({
          success: false,
          code: 'VALIDATION_ERROR',
          message: err.message,
        });
      }
      return next(err);
    }
  },

  /**
   * POST /api/v1/options/hazard-categories
   */
  async createHazardCategory(req, res, next) {
    try {
      const { label } = req.body || {};
      const check = validateLabel(label, 'kategori bahaya');
      if (!check.valid) {
        return res.status(400).json({
          success: false,
          code: 'VALIDATION_ERROR',
          message: check.message,
        });
      }

      const created = await optionModel.addHazardCategory({
        label: check.value,
        adminId: req.user?.id || null,
      });

      return res.status(201).json({
        success: true,
        message: `Kategori bahaya "${created.label}" berhasil ditambahkan.`,
        data: created,
      });
    } catch (err) {
      if (err.statusCode === 409 || err.code === 'DUPLICATE_OPTION') {
        return res.status(409).json({
          success: false,
          code: 'DUPLICATE_OPTION',
          message: err.message,
        });
      }
      if (err.statusCode === 400 || err.code === 'VALIDATION_ERROR') {
        return res.status(400).json({
          success: false,
          code: 'VALIDATION_ERROR',
          message: err.message,
        });
      }
      return next(err);
    }
  },

  /**
   * POST /api/v1/options/risk-levels
   */
  async createRiskLevel(req, res, next) {
    try {
      const body = req.body || {};
      const check = validateLabel(body.label, 'tingkat risiko');
      if (!check.valid) {
        return res.status(400).json({
          success: false,
          code: 'VALIDATION_ERROR',
          message: check.message,
        });
      }

      const rawBand = body.severityBand || body.severity_band;
      const cleanBand = typeof rawBand === 'string' ? rawBand.trim().toUpperCase() : '';
      if (!VALID_SEVERITY_BANDS.includes(cleanBand)) {
        return res.status(400).json({
          success: false,
          code: 'INVALID_SEVERITY_BAND',
          message: 'Klasifikasi keparahan (severity band) wajib dipilih: LOW, MEDIUM, HIGH, atau CRITICAL.',
        });
      }

      const created = await optionModel.addRiskLevel({
        label: check.value,
        severityBand: cleanBand,
        adminId: req.user?.id || null,
      });

      return res.status(201).json({
        success: true,
        message: `Tingkat risiko "${created.label}" berhasil ditambahkan.`,
        data: created,
      });
    } catch (err) {
      if (err.statusCode === 409 || err.code === 'DUPLICATE_OPTION') {
        return res.status(409).json({
          success: false,
          code: 'DUPLICATE_OPTION',
          message: err.message,
        });
      }
      if (err.statusCode === 400 || err.code === 'VALIDATION_ERROR' || err.code === 'INVALID_SEVERITY_BAND') {
        return res.status(400).json({
          success: false,
          code: err.code || 'VALIDATION_ERROR',
          message: err.message,
        });
      }
      return next(err);
    }
  },
};

export default optionController;
