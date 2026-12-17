const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const authRoutes = require('./routes/auth');
const propertiesRoutes = require('./routes/properties');
const contactRoutes = require('./routes/contact');

const app = express();

const allowedOrigins = (process.env.CLIENT_URL || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }
        return callback(null, false);
    },
    credentials: true
}));

app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
});

app.use(express.json({ limit: '12mb' }));
app.use(express.urlencoded({ limit: '12mb', extended: true }));

if (process.env.NODE_ENV !== 'test') {
    app.use((req, _res, next) => {
        console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
        next();
    });
}

app.get('/api/health', (_req, res) => {
    res.json({
        status: 'ok',
        service: 'LandGuard API',
        version: '2.0.0',
        dbConnected: mongoose.connection.readyState === 1
    });
});

app.use('/api/auth', authRoutes);
app.use('/api/properties', propertiesRoutes);
app.use('/api/contact', contactRoutes);

app.use((req, res) => {
    res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

app.use((err, _req, res, _next) => {
    if (err.type === 'entity.too.large') {
        return res.status(413).json({ message: 'Uploaded payload exceeds the 12MB server limit.' });
    }
    const status = err.status || 500;
    return res.status(status).json({
        message: err.message || 'Internal server error.'
    });
});

module.exports = app;
