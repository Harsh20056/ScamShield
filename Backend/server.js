// Load .env before anything that reads process.env
require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');

connectDB();

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`ScamShield server running on port ${PORT}`));
