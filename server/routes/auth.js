const crypto = require('crypto');
const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { authenticateToken, getJwtSecret } = require('../middleware/auth');
const { validatePassword, isValidEmail } = require('../utils/validators');
const { sendPasswordResetEmail } = require('../utils/mailer');

const router = express.Router();

const SELF_REGISTRABLE_ROLES = ['Buyer', 'Seller'];
const MAX_FAILED_LOGIN_ATTEMPTS = 3;

const hashToken = (token) => crypto.createHash('sha256').update(String(token)).digest('hex');

router.post('/register', async (req, res) => {
    try {
        const { name, email, password, role } = req.body || {};

        if (!name || typeof name !== 'string' || name.trim().length < 2) {
            return res.status(400).json({ message: 'Please provide your full name (at least 2 characters).' });
        }

        if (!isValidEmail(email)) {
            return res.status(400).json({ message: 'Please provide a valid email address.' });
        }

        const passwordError = validatePassword(password);
        if (passwordError) {
            return res.status(400).json({ message: passwordError });
        }

        const normalizedRole = typeof role === 'string'
            ? role.trim().charAt(0).toUpperCase() + role.trim().slice(1).toLowerCase()
            : 'Buyer';

        if (!SELF_REGISTRABLE_ROLES.includes(normalizedRole)) {
            return res.status(403).json({
                message: 'Self-registration is restricted to Buyer and Seller accounts. Registrar accounts must be provisioned by an administrator.'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const existingUser = await User.findOne({ email: normalizedEmail });
        if (existingUser) {
            return res.status(409).json({ message: 'An account with this email already exists.' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const newUser = new User({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            role: normalizedRole
        });

        await newUser.save();
        return res.status(201).json({
            message: 'Account created successfully! Please sign in.',
            user: {
                id: newUser._id,
                name: newUser.name,
                email: newUser.email,
                role: newUser.role
            }
        });
    } catch (err) {
        return res.status(500).json({ message: 'Registration failed.', error: err.message });
    }
});

router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body || {};

        if (!isValidEmail(email) || !password) {
            return res.status(400).json({ message: 'Email and password are required.' });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const user = await User.findOne({ email: normalizedEmail });
        if (!user) {
            return res.status(401).json({ message: 'Invalid email or password.' });
        }

        if (user.isLocked || (user.failedLoginAttempts || 0) >= MAX_FAILED_LOGIN_ATTEMPTS) {
            return res.status(423).json({
                message: 'Your account has been locked after 3 failed login attempts. Please reset your password to unlock your account.',
                accountLocked: true,
                requiresPasswordReset: true,
                failedLoginAttempts: user.failedLoginAttempts || MAX_FAILED_LOGIN_ATTEMPTS,
                attemptsRemaining: 0,
                maxAttempts: MAX_FAILED_LOGIN_ATTEMPTS
            });
        }

        if (!user.password || !(user.password.startsWith('$2a$') || user.password.startsWith('$2b$'))) {
            return res.status(500).json({ message: 'Account password configuration is invalid. Please reset your password.' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            const nextAttempts = (user.failedLoginAttempts || 0) + 1;
            user.failedLoginAttempts = nextAttempts;

            if (nextAttempts >= MAX_FAILED_LOGIN_ATTEMPTS) {
                user.isLocked = true;
                user.lockedAt = new Date();
                await user.save();

                return res.status(423).json({
                    message: 'Your account has been locked after 3 failed login attempts. Please reset your password to unlock your account.',
                    accountLocked: true,
                    requiresPasswordReset: true,
                    failedLoginAttempts: nextAttempts,
                    attemptsRemaining: 0,
                    maxAttempts: MAX_FAILED_LOGIN_ATTEMPTS
                });
            }

            const attemptsRemaining = MAX_FAILED_LOGIN_ATTEMPTS - nextAttempts;
            await user.save();

            return res.status(401).json({
                message: `Invalid email or password. You have ${attemptsRemaining} ${attemptsRemaining === 1 ? 'attempt' : 'attempts'} remaining before your account is locked.`,
                accountLocked: false,
                failedLoginAttempts: nextAttempts,
                attemptsRemaining,
                maxAttempts: MAX_FAILED_LOGIN_ATTEMPTS
            });
        }

        if (user.failedLoginAttempts > 0 || user.isLocked || user.lockedAt) {
            user.failedLoginAttempts = 0;
            user.isLocked = false;
            user.lockedAt = null;
            await user.save();
        }

        const token = jwt.sign(
            { id: user._id.toString(), role: user.role, name: user.name, email: user.email },
            getJwtSecret(),
            { expiresIn: '1d' }
        );

        return res.json({
            token,
            role: user.role,
            name: user.name,
            email: user.email,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    } catch (err) {
        return res.status(500).json({ message: 'Login failed.', error: err.message });
    }
});

router.get('/me', authenticateToken, async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password -resetPasswordToken -resetPasswordExpires');
        if (!user) {
            return res.status(404).json({ message: 'User not found.' });
        }
        return res.json({
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            searchHistory: user.searchHistory || []
        });
    } catch (err) {
        return res.status(500).json({ message: 'Failed to load profile.', error: err.message });
    }
});

router.post('/forgot-password', async (req, res) => {
    try {
        const { email } = req.body || {};
        if (!isValidEmail(email)) {
            return res.status(400).json({ message: 'Please provide a valid email address.' });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const user = await User.findOne({ email: normalizedEmail });

        if (user) {
            const rawToken = crypto.randomBytes(24).toString('hex');
            user.resetPasswordToken = hashToken(rawToken);
            user.resetPasswordExpires = new Date(Date.now() + 3600000);
            await user.save();

            const clientOrigin = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, '');
            const resetUrl = `${clientOrigin}/reset-password/${rawToken}`;

            try {
                const mailResult = await sendPasswordResetEmail({
                    to: user.email,
                    name: user.name,
                    resetUrl
                });
                if (mailResult.sent && process.env.NODE_ENV !== 'test') {
                    console.log(`[MAILER] Password reset email sent to ${user.email} (${mailResult.messageId})`);
                }
            } catch (mailErr) {
                console.error(`[MAILER] SMTP error sending reset email to ${user.email}:`, mailErr.message);
                if (process.env.NODE_ENV !== 'production' && process.env.NODE_ENV !== 'test') {
                    console.log(`[MAILER FALLBACK] RESET LINK for ${user.email}: ${resetUrl}`);
                }
            }
        }

        // Always return 200 to prevent account enumeration
        return res.status(200).json({
            message: 'If an account with that email exists, password reset instructions have been sent.'
        });
    } catch (err) {
        return res.status(500).json({ message: 'Server error while processing request.', error: err.message });
    }
});

router.post('/reset-password', async (req, res) => {
    try {
        const { token, newPassword } = req.body || {};
        if (!token || typeof token !== 'string') {
            return res.status(400).json({ message: 'Reset token is required.' });
        }

        const passwordError = validatePassword(newPassword);
        if (passwordError) {
            return res.status(400).json({ message: passwordError });
        }

        const user = await User.findOne({
            resetPasswordToken: hashToken(token),
            resetPasswordExpires: { $gt: new Date() }
        });

        if (!user) {
            return res.status(400).json({ message: 'Password reset link is invalid or has expired.' });
        }

        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(newPassword, salt);
        user.resetPasswordToken = undefined;
        user.resetPasswordExpires = undefined;
        user.failedLoginAttempts = 0;
        user.isLocked = false;
        user.lockedAt = null;
        await user.save();

        return res.json({ message: 'Password updated and account unlocked! You can now sign in with your new password.' });
    } catch (err) {
        return res.status(500).json({ message: 'Failed to reset password.', error: err.message });
    }
});

router.get('/history', authenticateToken, async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('searchHistory');
        if (!user) return res.status(404).json({ message: 'User not found.' });
        return res.json({ history: user.searchHistory || [] });
    } catch (err) {
        return res.status(500).json({ message: 'Failed to load search history.', error: err.message });
    }
});

router.post('/history', authenticateToken, async (req, res) => {
    try {
        const rawTitle = req.body?.titleNumber;
        if (!rawTitle || typeof rawTitle !== 'string' || !rawTitle.trim()) {
            return res.status(400).json({ message: 'Title number is required.' });
        }

        const titleNumber = rawTitle.trim().toUpperCase();
        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ message: 'User not found.' });

        user.searchHistory = (user.searchHistory || []).filter(
            (item) => item.toUpperCase() !== titleNumber
        );
        user.searchHistory.unshift(titleNumber);
        if (user.searchHistory.length > 8) {
            user.searchHistory = user.searchHistory.slice(0, 8);
        }

        await user.save();
        return res.json({ history: user.searchHistory });
    } catch (err) {
        return res.status(500).json({ message: 'Failed to save search history.', error: err.message });
    }
});

router.delete('/history', authenticateToken, async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ message: 'User not found.' });
        user.searchHistory = [];
        await user.save();
        return res.json({ history: [] });
    } catch (err) {
        return res.status(500).json({ message: 'Failed to clear search history.', error: err.message });
    }
});

module.exports = router;
