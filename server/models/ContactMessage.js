const mongoose = require('mongoose');

const ContactReplySchema = new mongoose.Schema({
    senderName: { type: String, required: true, trim: true, maxlength: 120 },
    senderRole: { type: String, enum: ['Registrar', 'User'], required: true },
    message: { type: String, required: true, trim: true, maxlength: 3000 },
    createdAt: { type: Date, default: Date.now }
}, { _id: true });

const ContactMessageSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    senderRole: { type: String, enum: ['Guest', 'Buyer', 'Seller', 'Registrar'], default: 'Guest' },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, lowercase: true, trim: true, maxlength: 160 },
    subject: { type: String, default: 'General Inquiry', trim: true, maxlength: 120 },
    titleNumber: { type: String, trim: true, uppercase: true, maxlength: 60, default: '' },
    message: { type: String, required: true, trim: true, maxlength: 3000 },
    ticketRef: { type: String, required: true, unique: true },
    status: {
        type: String,
        enum: ['New', 'Reviewed', 'Resolved'],
        default: 'New'
    },
    replies: { type: [ContactReplySchema], default: [] },
    registrarReply: { type: String, trim: true, maxlength: 3000, default: '' },
    repliedBy: { type: String, trim: true, maxlength: 120, default: '' },
    repliedAt: { type: Date, default: null }
}, { timestamps: true });

module.exports = mongoose.model('ContactMessage', ContactMessageSchema);
