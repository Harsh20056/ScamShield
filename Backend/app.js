const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const verifyRoutes = require('./routes/verifyRoutes');

const DEFAULT_ORIGINS = 'https://vexite-hack-innovate-scam-shield.vercel.app,http://localhost:5173';
const allowedOrigins = (process.env.ALLOWED_ORIGINS || DEFAULT_ORIGINS)
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const app = express();

// Number of proxies in front of the app. Never set this to `true`: clients
// could then fake their IP address and dodge the rate limit.
const proxyHops = Number.parseInt(process.env.TRUST_PROXY_HOPS ?? '1', 10);
app.set('trust proxy', Number.isInteger(proxyHops) && proxyHops >= 0 ? proxyHops : 1);

app.use(helmet());
app.use(cors({ origin: allowedOrigins, methods: ['GET', 'POST'] }));
app.use(express.json());

app.use('/api/verify', verifyRoutes);

// Health Check Endpoints
app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'ScamShield AI Backend API is running' });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'ScamShield Backend is running' });
});

// Generic errors only: no stack traces or internal messages
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const isClientError = err.status >= 400 && err.status < 500;
  if (!isClientError) console.error('Unhandled request error:', err.name);
  return res
    .status(isClientError ? err.status : 500)
    .json({ error: isClientError ? 'Invalid request.' : 'Something went wrong.' });
});

module.exports = app;
