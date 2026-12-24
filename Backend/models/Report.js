const mongoose = require('mongoose');

const RETENTION_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

const ReportSchema = new mongoose.Schema({
  companyClaimed: { type: String, default: 'Unknown' },
  riskScore: { type: Number, default: null },
  reason: { type: String, default: '' },
  verdict: { type: String, enum: ['SAFE', 'SUSPICIOUS', 'HIGH_RISK_SCAM', 'NOT_ENOUGH_INFO'], required: true },
  summary: { type: String, required: true },
  redFlags: { type: [String], default: [] },
  greenFlags: { type: [String], default: [] },
  verificationSteps: { type: [String], default: [] },
  createdAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, default: () => new Date(Date.now() + RETENTION_MS) }
});

// MongoDB deletes each report once its expiresAt has passed
ReportSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('Report', ReportSchema);
