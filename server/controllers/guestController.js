/**
 * SPLD SAFETY - Guest Mode Read-Only Controller
 * Serves sanitized Dashboard analytics with strict privacy allowlist (no PII, no location details, no evidence)
 */

import { dashboardModel } from '../models/dashboardModel.js';

export const guestController = {
  /**
   * GET /api/v1/guest/dashboard
   * Read-only sanitized K3 Dashboard summary for Guest visitors.
   * Deliberately ignores department and operational_area filters to prevent internal probing.
   */
  async getDashboard(req, res, next) {
    try {
      const { from_date, startDate, to_date, endDate } = req.query || {};

      const data = await dashboardModel.getGuestDashboardData({
        from_date: from_date || startDate,
        to_date: to_date || endDate,
      });

      return res.status(200).json({
        success: true,
        message: 'Ringkasan dashboard Guest berhasil diambil.',
        data,
      });
    } catch (err) {
      return next(err);
    }
  },
};

export default guestController;
