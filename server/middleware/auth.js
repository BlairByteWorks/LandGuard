const jwt = require('jsonwebtoken');

const getJwtSecret = () => {
    const secret = process.env.JWT_SECRET && process.env.JWT_SECRET.trim();
    if (secret) return secret;
    if (process.env.NODE_ENV === 'test') {
        return 'landguard_test_secret_key_only';
    }
    throw new Error('JWT_SECRET environment variable is required.');
};

const extractToken = (req) => {
    const authHeader = req.headers['authorization'];
    if (authHeader && authHeader.startsWith('Bearer ')) {
        return authHeader.slice(7).trim();
    }
    const legacyHeader = req.header('x-auth-token');
    return legacyHeader ? legacyHeader.trim() : null;
};

const normalizeUserPayload = (decoded) => {
    const source = decoded && decoded.user ? decoded.user : decoded;
    return {
        id: source.id || source._id,
        role: source.role,
        name: source.name,
        email: source.email
    };
};

const authenticateToken = (req, res, next) => {
    const token = extractToken(req);
    if (!token) {
        return res.status(401).json({ message: 'Access denied. Authentication token required.' });
    }

    try {
        const decoded = jwt.verify(token, getJwtSecret());
        const user = normalizeUserPayload(decoded);
        if (!user.id || !user.role) {
            return res.status(401).json({ message: 'Invalid token payload.' });
        }
        req.user = user;
        return next();
    } catch (err) {
        return res.status(401).json({ message: 'Invalid or expired token.' });
    }
};

const optionalAuth = (req, res, next) => {
    const token = extractToken(req);
    if (!token) return next();

    try {
        const decoded = jwt.verify(token, getJwtSecret());
        const user = normalizeUserPayload(decoded);
        if (user.id && user.role) {
            req.user = user;
        }
    } catch (_err) {
        // Ignore invalid optional tokens on public endpoints
    }
    return next();
};

const requireRole = (...allowedRoles) => (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({ message: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
        return res.status(403).json({
            message: `Forbidden: requires ${allowedRoles.join(' or ')} privileges.`
        });
    }
    return next();
};

module.exports = {
    getJwtSecret,
    authenticateToken,
    optionalAuth,
    requireRole
};
