const crypto = require('crypto');
const express = require('express');
const mongoose = require('mongoose');
const ContactMessage = require('../models/ContactMessage');
const { authenticateToken, optionalAuth, requireRole } = require('../middleware/auth');
const { isValidEmail } = require('../utils/validators');

const router = express.Router();

router.post('/', optionalAuth, async (req, res) => {
    try {
        const { name, email, subject, titleNumber, message } = req.body || {};

        if (!name || typeof name !== 'string' || name.trim().length < 2) {
            return res.status(400).json({ message: 'Please enter your full name.' });
        }
        if (!isValidEmail(email)) {
            return res.status(400).json({ message: 'Please enter a valid email address.' });
        }
        if (!message || typeof message !== 'string' || message.trim().length < 10) {
            return res.status(400).json({ message: 'Please enter a message of at least 10 characters.' });
        }

        const ticketRef = `LG-MSG-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
        const cleanTitle = titleNumber && String(titleNumber).trim()
            ? String(titleNumber).trim().toUpperCase().slice(0, 60)
            : '';

        const saved = await ContactMessage.create({
            userId: req.user?.id || null,
            senderRole: req.user?.role || 'Guest',
            name: name.trim(),
            email: email.trim().toLowerCase(),
            subject: subject && String(subject).trim() ? String(subject).trim() : 'General Inquiry',
            titleNumber: cleanTitle,
            message: message.trim(),
            ticketRef
        });

        return res.status(201).json({
            message: 'Thank you! Your inquiry has been routed to the Registrar Support Inbox.',
            ticketRef: saved.ticketRef,
            inquiry: saved
        });
    } catch (err) {
        return res.status(500).json({ message: 'Failed to send message.', error: err.message });
    }
});

router.get('/track', async (req, res) => {
    try {
        const { ticketRef, email } = req.query || {};
        if (!ticketRef || !String(ticketRef).trim() || !isValidEmail(email)) {
            return res.status(400).json({
                message: 'Please enter both your Ticket Reference and Email Address.'
            });
        }

        const inquiry = await ContactMessage.findOne({
            ticketRef: String(ticketRef).trim().toUpperCase(),
            email: String(email).trim().toLowerCase()
        }).select('ticketRef name email subject titleNumber message status senderRole replies registrarReply repliedBy repliedAt createdAt updatedAt');

        if (!inquiry) {
            return res.status(404).json({
                message: 'No inquiry found matching that Ticket Reference and Email.'
            });
        }

        return res.json({ inquiry });
    } catch (err) {
        return res.status(500).json({ message: 'Failed to look up inquiry.', error: err.message });
    }
});

router.get('/mine', authenticateToken, async (req, res) => {
    try {
        const clauses = [{ userId: req.user.id }];
        if (req.user.email) {
            clauses.push({ email: String(req.user.email).trim().toLowerCase() });
        }

        const messages = await ContactMessage.find({ $or: clauses })
            .sort({ updatedAt: -1 })
            .limit(100);
        return res.json(messages);
    } catch (err) {
        return res.status(500).json({ message: 'Failed to load your inquiries.', error: err.message });
    }
});

router.get('/', authenticateToken, requireRole('Registrar'), async (_req, res) => {
    try {
        const messages = await ContactMessage.find().sort({ updatedAt: -1 }).limit(100);
        return res.json(messages);
    } catch (err) {
        return res.status(500).json({ message: 'Failed to load inquiries.', error: err.message });
    }
});

router.post('/:id/reply', authenticateToken, requireRole('Registrar'), async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ message: 'Invalid inquiry ID.' });
        }

        const { reply, status } = req.body || {};
        const cleanReply = typeof reply === 'string' ? reply.trim() : '';
        if (cleanReply.length < 5) {
            return res.status(400).json({
                message: 'Please enter an official reply of at least 5 characters.'
            });
        }

        const nextStatus = ['Reviewed', 'Resolved'].includes(status) ? status : 'Resolved';

        const inquiry = await ContactMessage.findById(req.params.id);
        if (!inquiry) {
            return res.status(404).json({ message: 'Inquiry not found.' });
        }

        const registrarName = req.user.name || 'Chief Registrar';
        const now = new Date();
        inquiry.replies.push({
            senderName: registrarName,
            senderRole: 'Registrar',
            message: cleanReply,
            createdAt: now
        });
        inquiry.registrarReply = cleanReply;
        inquiry.repliedBy = registrarName;
        inquiry.repliedAt = now;
        inquiry.status = nextStatus;

        await inquiry.save();

        return res.json({
            message: 'Official reply sent to inquirer.',
            inquiry
        });
    } catch (err) {
        return res.status(500).json({ message: 'Failed to send reply.', error: err.message });
    }
});

router.post('/:id/followup', authenticateToken, async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ message: 'Invalid inquiry ID.' });
        }

        const { message } = req.body || {};
        const cleanMessage = typeof message === 'string' ? message.trim() : '';
        if (cleanMessage.length < 5) {
            return res.status(400).json({
                message: 'Please enter a follow-up message of at least 5 characters.'
            });
        }

        const inquiry = await ContactMessage.findById(req.params.id);
        if (!inquiry) {
            return res.status(404).json({ message: 'Inquiry not found.' });
        }

        const matchesUser = inquiry.userId && String(inquiry.userId) === String(req.user.id);
        const matchesEmail = Boolean(req.user.email) && inquiry.email === String(req.user.email).trim().toLowerCase();
        if (!matchesUser && !matchesEmail) {
            return res.status(403).json({ message: 'Forbidden: you can only reply to your own inquiries.' });
        }

        inquiry.replies.push({
            senderName: req.user.name || inquiry.name,
            senderRole: 'User',
            message: cleanMessage,
            createdAt: new Date()
        });
        inquiry.status = 'New';

        await inquiry.save();

        return res.json({
            message: 'Follow-up added and sent to the Registrar Support Inbox.',
            inquiry
        });
    } catch (err) {
        return res.status(500).json({ message: 'Failed to add follow-up.', error: err.message });
    }
});

router.patch('/:id', authenticateToken, requireRole('Registrar'), async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ message: 'Invalid inquiry ID.' });
        }

        const { status } = req.body || {};
        if (!['New', 'Reviewed', 'Resolved'].includes(status)) {
            return res.status(400).json({ message: 'Status must be New, Reviewed, or Resolved.' });
        }

        const updated = await ContactMessage.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true }
        );
        if (!updated) {
            return res.status(404).json({ message: 'Inquiry not found.' });
        }

        return res.json({ message: 'Inquiry status updated.', inquiry: updated });
    } catch (err) {
        return res.status(500).json({ message: 'Failed to update inquiry.', error: err.message });
    }
});

module.exports = router;
