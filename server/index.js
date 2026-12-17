const dotenv = require('dotenv');
const mongoose = require('mongoose');
const app = require('./app');
const { getJwtSecret } = require('./middleware/auth');

dotenv.config();

const startServer = async () => {
    if (!process.env.MONGO_URI) {
        console.error('FATAL: MONGO_URI is not set in environment variables.');
        process.exit(1);
    }

    try {
        getJwtSecret();
    } catch (err) {
        console.error(`FATAL: ${err.message}`);
        process.exit(1);
    }

    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected to MongoDB successfully.');
    } catch (err) {
        console.error('MongoDB Connection Error:', err.message);
        process.exit(1);
    }

    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => {
        console.log(`LandGuard API server running on http://localhost:${PORT}`);
    });
};

startServer();
