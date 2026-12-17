process.env.NODE_ENV = 'test';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

const app = require('../app');
const { getJwtSecret } = require('../middleware/auth');
const {
    validatePassword,
    isValidEmail,
    escapeRegex,
    validateDeedDocument,
    computeTrustScore,
    maskOwnerIdNumber
} = require('../utils/validators');
const { buildFallbackValuation } = require('../utils/aiClient');
const {
    generateCertificateNumber,
    computeFingerprint,
    buildOfficialDeedSvg
} = require('../utils/deedCertificate');
const {
    resolveKenyaCoordinates,
    isWithinKenyaBounds,
    sanitizePropertyImages
} = require('../utils/kenyaLocations');

let server;
let baseUrl;

const makeToken = (payload) => jwt.sign(payload, getJwtSecret(), { expiresIn: '1h' });

describe('LandGuard API & Security Suite', () => {
    before(async () => {
        await new Promise((resolve) => {
            server = app.listen(0, () => {
                const { port } = server.address();
                baseUrl = `http://127.0.0.1:${port}`;
                resolve();
            });
        });
    });

    after(async () => {
        if (server) {
            await new Promise((resolve) => server.close(resolve));
        }
    });

    it('GET /api/health returns service status 200', async () => {
        const res = await fetch(`${baseUrl}/api/health`);
        assert.equal(res.status, 200);
        const body = await res.json();
        assert.equal(body.status, 'ok');
        assert.equal(body.service, 'LandGuard API');
    });

    it('Blocks unauthenticated access to Registrar, Marketplace, and protected routes (401)', async () => {
        const endpoints = [
            { method: 'GET', path: '/api/properties/marketplace' },
            { method: 'GET', path: '/api/properties/users/directory' },
            { method: 'POST', path: '/api/properties/registrar-issue' },
            { method: 'GET', path: '/api/properties/pending' },
            { method: 'GET', path: '/api/properties/verified' },
            { method: 'GET', path: '/api/properties/rejected' },
            { method: 'GET', path: '/api/properties/stats' },
            { method: 'PUT', path: '/api/properties/verify/507f1f77bcf86cd799439011' },
            { method: 'PUT', path: '/api/properties/reject/507f1f77bcf86cd799439011' },
            { method: 'GET', path: '/api/properties/507f1f77bcf86cd799439011/deed' },
            { method: 'GET', path: '/api/properties/507f1f77bcf86cd799439011/certificate' },
            { method: 'GET', path: '/api/properties/me' },
            { method: 'GET', path: '/api/contact' },
            { method: 'GET', path: '/api/auth/me' }
        ];

        for (const ep of endpoints) {
            const res = await fetch(`${baseUrl}${ep.path}`, { method: ep.method });
            assert.equal(res.status, 401, `Expected 401 for ${ep.method} ${ep.path}`);
        }
    });

    it('Enforces RBAC roles: Buyer and Seller cannot access Registrar routes or issue deeds (403)', async () => {
        const buyerToken = makeToken({ id: '507f1f77bcf86cd799439011', role: 'Buyer', name: 'Test Buyer' });
        const sellerToken = makeToken({ id: '507f1f77bcf86cd799439012', role: 'Seller', name: 'Test Seller' });

        for (const token of [buyerToken, sellerToken]) {
            const pendingRes = await fetch(`${baseUrl}/api/properties/pending`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            assert.equal(pendingRes.status, 403);

            const statsRes = await fetch(`${baseUrl}/api/properties/stats`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            assert.equal(statsRes.status, 403);

            const dirRes = await fetch(`${baseUrl}/api/properties/users/directory`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            assert.equal(dirRes.status, 403);

            const issueRes = await fetch(`${baseUrl}/api/properties/registrar-issue`, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ titleNumber: 'LR-999/NBO' })
            });
            assert.equal(issueRes.status, 403);

            const verifyRes = await fetch(`${baseUrl}/api/properties/verify/507f1f77bcf86cd799439011`, {
                method: 'PUT',
                headers: { Authorization: `Bearer ${token}` }
            });
            assert.equal(verifyRes.status, 403);

            const contactRes = await fetch(`${baseUrl}/api/contact`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            assert.equal(contactRes.status, 403);
        }

        const buyerAddRes = await fetch(`${baseUrl}/api/properties/add`, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${buyerToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ titleNumber: 'LR-1/NBO' })
        });
        assert.equal(buyerAddRes.status, 403);
    });

    it('Blocks self-registration as Registrar (403) and weak passwords (400)', async () => {
        const registrarRegRes = await fetch(`${baseUrl}/api/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: 'Rogue Admin',
                email: 'rogue@example.com',
                password: 'StrongPassword1',
                role: 'Registrar'
            })
        });
        assert.equal(registrarRegRes.status, 403);

        const weakPwRes = await fetch(`${baseUrl}/api/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: 'Jane Doe',
                email: 'jane@example.com',
                password: 'weak',
                role: 'Buyer'
            })
        });
        assert.equal(weakPwRes.status, 400);
    });

    it('Validates input sanitizers, deed mime checks, and trust score calculation', () => {
        assert.equal(validatePassword('ValidPass1'), null);
        assert.ok(validatePassword('short1A'));
        assert.ok(validatePassword('alllowercase1'));
        assert.equal(isValidEmail('buyer@landguard.com'), true);
        assert.equal(isValidEmail('bad-email'), false);
        assert.equal(escapeRegex('LR-123.*(NBO)'), 'LR-123\\.\\*\\(NBO\\)');

        assert.equal(validateDeedDocument('data:application/pdf;base64,JVBERi0xLjQ=').valid, true);
        assert.equal(validateDeedDocument('data:text/html;base64,PHNjcmlwdD4=').valid, false);

        const verifiedScore = computeTrustScore(
            { status: 'Verified' },
            { variancePercentage: 4 },
            [{}, {}]
        );
        assert.ok(verifiedScore.score >= 90);
        assert.equal(verifiedScore.label, 'High Integrity');

        const rejectedScore = computeTrustScore(
            { status: 'Rejected' },
            { variancePercentage: 40 },
            [{}]
        );
        assert.ok(rejectedScore.score <= 20);
        assert.equal(rejectedScore.label, 'High Risk / Rejected');
    });

    it('Generates Official Sealed Title Deed SVG and SHA-256 integrity fingerprint', () => {
        const certNo = generateCertificateNumber();
        assert.match(certNo, /^LG-CERT-\d{4}-[A-F0-9]{6}$/);

        const fp = computeFingerprint('LR-10421/NBO');
        assert.match(fp, /^[A-F0-9]{64}$/);

        const dataUrl = buildOfficialDeedSvg({
            titleNumber: 'LR-10421/NBO',
            certificateNumber: certNo,
            county: 'Nairobi',
            locationWard: 'Kilimani',
            tenureType: 'Freehold',
            landUse: 'Residential',
            sizeAcres: 0.5,
            listingPrice: 22500000,
            deedPlanNumber: 'DP-10421',
            ownerName: 'Wanjiku Mwangi',
            ownerIdNumber: 'KE-ID-28491022',
            encumbrances: 'NIL',
            registrarName: 'Chief Registrar',
            deedFingerprint: fp
        });
        assert.ok(dataUrl.startsWith('data:image/svg+xml;base64,'));
        const decoded = Buffer.from(dataUrl.split(',')[1], 'base64').toString('utf-8');
        assert.ok(decoded.includes('CERTIFICATE OF TITLE'));
        assert.ok(decoded.includes('CHIEF LAND REGISTRAR'));
        assert.ok(decoded.includes('LR-10421/NBO'));
        assert.ok(decoded.includes(certNo));
    });

    it('Computes Kenyan ward benchmark fallback valuations accurately', () => {
        const known = buildFallbackValuation({
            sizeAcres: 1.0,
            locationWard: 'Karen',
            askingPrice: 36000000
        });
        assert.equal(known.areaKnown, true);
        assert.equal(known.matchedLocation, 'Karen');
        assert.equal(known.isHighRisk, false);
        assert.equal(known.riskLevel, 'Low');
        assert.equal(known.aiServiceOnline, false);

        const overpriced = buildFallbackValuation({
            sizeAcres: 0.5,
            locationWard: 'Ruiru',
            askingPrice: 20000000
        });
        assert.equal(overpriced.isHighRisk, true);
        assert.equal(overpriced.varianceDirection, 'above');
        assert.equal(overpriced.riskLevel, 'High');
    });

    it('Resolves Kenyan coordinates, validates bounds, and sanitizes property images', () => {
        const karen = resolveKenyaCoordinates('Karen', 'Nairobi');
        assert.equal(karen.matched, true);
        assert.equal(isWithinKenyaBounds(karen.lat, karen.lng), true);

        const mombasaRd = resolveKenyaCoordinates('Mombasa Road', 'Nairobi');
        assert.equal(mombasaRd.matched, true);
        assert.equal(isWithinKenyaBounds(mombasaRd.lat, mombasaRd.lng), true);

        assert.equal(isWithinKenyaBounds(51.5, -0.1), false); // Outside Kenya
        assert.equal(isWithinKenyaBounds('abc', 36.8), false);

        const imgs = sanitizePropertyImages([
            '/properties/kilimani.jpg',
            'data:image/jpeg;base64,/9j/4AAQ',
            'javascript:alert(1)',
            '/properties/karen.jpg',
            '/properties/westlands.jpg',
            '/properties/ruiru.jpg'
        ]);
        assert.equal(imgs.length, 4);
        assert.equal(imgs.includes('javascript:alert(1)'), false);
    });

    it('Rejects Registrar rejection requests with missing or short reasons (400)', async () => {
        const registrarToken = makeToken({ id: '507f1f77bcf86cd799439013', role: 'Registrar', name: 'Chief Registrar' });

        const emptyRes = await fetch(`${baseUrl}/api/properties/reject/507f1f77bcf86cd799439011`, {
            method: 'PUT',
            headers: {
                Authorization: `Bearer ${registrarToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ category: 'Missing Official Registrar Seal / Stamp', reason: '' })
        });
        assert.equal(emptyRes.status, 400);

        const shortRes = await fetch(`${baseUrl}/api/properties/reject/507f1f77bcf86cd799439011`, {
            method: 'PUT',
            headers: {
                Authorization: `Bearer ${registrarToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ category: 'Missing Official Registrar Seal / Stamp', reason: 'Too short' })
        });
        assert.equal(shortRes.status, 400);
    });

    it('Enforces auth, RBAC, and validation on Contact Support & Reply endpoints', async () => {
        const buyerToken = makeToken({ id: '507f1f77bcf86cd799439011', role: 'Buyer', name: 'Test Buyer' });
        const sellerToken = makeToken({ id: '507f1f77bcf86cd799439012', role: 'Seller', name: 'Test Seller' });
        const registrarToken = makeToken({ id: '507f1f77bcf86cd799439013', role: 'Registrar', name: 'Chief Registrar' });

        const mineUnauth = await fetch(`${baseUrl}/api/contact/mine`);
        assert.equal(mineUnauth.status, 401);

        const replyUnauth = await fetch(`${baseUrl}/api/contact/507f1f77bcf86cd799439011/reply`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ reply: 'Valid official reply message' })
        });
        assert.equal(replyUnauth.status, 401);

        for (const token of [buyerToken, sellerToken]) {
            const replyForbidden = await fetch(`${baseUrl}/api/contact/507f1f77bcf86cd799439011/reply`, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ reply: 'Attempted unauthorized reply' })
            });
            assert.equal(replyForbidden.status, 403);
        }

        const shortReply = await fetch(`${baseUrl}/api/contact/507f1f77bcf86cd799439011/reply`, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${registrarToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ reply: 'ok' })
        });
        assert.equal(shortReply.status, 400);

        const followupUnauth = await fetch(`${baseUrl}/api/contact/507f1f77bcf86cd799439011/followup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: 'Follow up question' })
        });
        assert.equal(followupUnauth.status, 401);

        const trackMissing = await fetch(`${baseUrl}/api/contact/track`);
        assert.equal(trackMissing.status, 400);

        const trackBadEmail = await fetch(`${baseUrl}/api/contact/track?ticketRef=LG-MSG-1234&email=not-an-email`);
        assert.equal(trackBadEmail.status, 400);
    });

    it('Masks proprietor national IDs cleanly for Official Search views', () => {
        assert.equal(maskOwnerIdNumber('KE-ID-28491022'), 'KE-ID-•••••022');
        assert.equal(maskOwnerIdNumber('28491022'), '•••••022');
        assert.equal(maskOwnerIdNumber(''), 'Registry Verified (Protected)');
    });

    it('Enforces auth and ObjectId validation on Buyer shortlist endpoints', async () => {
        const buyerToken = makeToken({ id: '507f1f77bcf86cd799439011', role: 'Buyer', name: 'Test Buyer' });

        const savedUnauth = await fetch(`${baseUrl}/api/properties/saved`);
        assert.equal(savedUnauth.status, 401);

        const toggleUnauth = await fetch(`${baseUrl}/api/properties/saved/507f1f77bcf86cd799439011`, {
            method: 'POST'
        });
        assert.equal(toggleUnauth.status, 401);

        const toggleBadId = await fetch(`${baseUrl}/api/properties/saved/not-a-valid-id`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${buyerToken}` }
        });
        assert.equal(toggleBadId.status, 400);
    });
});
