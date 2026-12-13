const router = require('express').Router();
const ctrl = require('../controllers/reports.controller');
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);
// GET /api/reports/daily?date=2026-10-15  |  /month-to-date?date=...  |  /monthly?date=...
router.get('/:type', asyncHandler(ctrl.getReport));

module.exports = router;
