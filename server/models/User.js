const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['Buyer', 'Seller', 'Registrar'], required: true },
    searchHistory: { type: [String], default: [] },
    savedProperties: {
        type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Property' }],
        default: []
    },
    resetPasswordToken: { type: String },
    resetPasswordExpires: { type: Date },
    failedLoginAttempts: { type: Number, default: 0 },
    isLocked: { type: Boolean, default: false },
    lockedAt: { type: Date, default: null }
}, { timestamps: true });

UserSchema.post('init', function (doc) {
    if (!doc.searchHistory) {
        doc.searchHistory = [];
    }
    if (!doc.savedProperties) {
        doc.savedProperties = [];
    }
    if (typeof doc.failedLoginAttempts !== 'number') {
        doc.failedLoginAttempts = 0;
    }
    if (typeof doc.isLocked !== 'boolean') {
        doc.isLocked = false;
    }
});

module.exports = mongoose.model('User', UserSchema);
