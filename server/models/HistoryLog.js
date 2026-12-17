const mongoose = require('mongoose');

const HistoryLogSchema = new mongoose.Schema({
    propertyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
    eventType: {
        type: String,
        enum: ['Submitted', 'Verified', 'Issued', 'Rejected', 'Transferred', 'Resubmitted', 'Historical'],
        default: 'Transferred'
    },
    transferDate: { type: Date, default: Date.now, required: true },
    previousOwner: { type: String, required: true, trim: true },
    newOwner: { type: String, required: true, trim: true },
    verifiedBy: { type: String, default: 'System', trim: true },
    notes: { type: String, default: '', trim: true }
}, { timestamps: true });

module.exports = mongoose.model('HistoryLog', HistoryLogSchema);
