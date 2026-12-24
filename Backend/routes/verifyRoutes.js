const express = require('express');
const router = express.Router();
const { beforeUpload, beforeAnalysis } = require('../middleware/scanLimits');
const { validateScan, verifyContent } = require('../controllers/verifyController');

// POST /api/verify - Scan text or uploaded image/PDF for fraud indicators
router.post('/', beforeUpload, validateScan, beforeAnalysis, verifyContent);

module.exports = router;
