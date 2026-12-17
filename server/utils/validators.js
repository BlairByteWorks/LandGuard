const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_DEED_MIME_TYPES = [
    'application/pdf',
    'image/png',
    'image/jpeg',
    'image/jpg',
    'image/webp'
];

const validatePassword = (password) => {
    if (typeof password !== 'string' || !PASSWORD_REGEX.test(password)) {
        return 'Password must be at least 8 characters long and contain an uppercase letter, a lowercase letter, and a number.';
    }
    return null;
};

const isValidEmail = (email) => typeof email === 'string' && EMAIL_REGEX.test(email.trim());

const escapeRegex = (str) => String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parseDataUrlMimeType = (dataUrl) => {
    if (typeof dataUrl !== 'string') return null;
    const match = dataUrl.match(/^data:([a-zA-Z0-9/+.-]+);base64,/);
    return match ? match[1].toLowerCase() : null;
};

const validateDeedDocument = (deedDocument) => {
    if (!deedDocument || typeof deedDocument !== 'string') {
        return { valid: false, message: 'A Title Deed document is required.' };
    }
    const mimeType = parseDataUrlMimeType(deedDocument);
    if (!mimeType || !ALLOWED_DEED_MIME_TYPES.includes(mimeType)) {
        return {
            valid: false,
            message: 'Invalid deed file format. Please upload a PDF, PNG, JPG, or WEBP document.'
        };
    }
    return { valid: true, mimeType };
};

const computeTrustScore = (property, valuation, historyLogs = []) => {
    const status = property?.status || 'Pending';
    let verificationPoints = 0;
    if (status === 'Verified') verificationPoints = 60;
    else if (status === 'Pending') verificationPoints = 25;
    else if (status === 'Draft') verificationPoints = 15;
    else verificationPoints = 5; // Rejected

    const variance = Number(valuation?.variancePercentage ?? 0);
    let pricingPoints = 25;
    if (variance > 35) pricingPoints = 5;
    else if (variance > 20) pricingPoints = 12;
    else if (variance > 10) pricingPoints = 20;

    const historyCount = Array.isArray(historyLogs) ? historyLogs.length : 0;
    const custodyPoints = Math.min(15, 5 + historyCount * 3);

    let score = verificationPoints + pricingPoints + custodyPoints;
    if (status === 'Rejected') {
        score = Math.min(score, 20);
    } else if (status === 'Pending' || status === 'Draft') {
        score = Math.min(score, 65);
    }

    let label = 'High Integrity';
    if (status === 'Rejected' || score < 35) label = 'High Risk / Rejected';
    else if (status !== 'Verified' || score < 70) label = 'Awaiting Verification';
    else if (variance > 20) label = 'Verified (Price Anomaly)';

    return {
        score: Math.max(0, Math.min(100, Math.round(score))),
        label,
        breakdown: {
            verificationPoints,
            pricingPoints,
            custodyPoints
        }
    };
};

const maskOwnerIdNumber = (rawId) => {
    const clean = String(rawId || '').trim();
    if (!clean || clean.toLowerCase() === 'registry verified') {
        return 'Registry Verified (Protected)';
    }
    const prefixMatch = clean.match(/^([A-Za-z]{2,4}-[A-Za-z]{2,4}-)(.+)$/);
    if (prefixMatch) {
        const [, prefix, rest] = prefixMatch;
        if (rest.length <= 3) return `${prefix}••••`;
        return `${prefix}${'•'.repeat(Math.min(5, rest.length - 3))}${rest.slice(-3)}`;
    }
    if (clean.length <= 3) return '••••';
    return `${'•'.repeat(Math.min(5, clean.length - 3))}${clean.slice(-3)}`;
};

module.exports = {
    PASSWORD_REGEX,
    ALLOWED_DEED_MIME_TYPES,
    validatePassword,
    isValidEmail,
    escapeRegex,
    parseDataUrlMimeType,
    validateDeedDocument,
    computeTrustScore,
    maskOwnerIdNumber
};
