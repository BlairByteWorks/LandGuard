const mongoose = require('mongoose');

const PropertySchema = new mongoose.Schema({
    titleNumber: { type: String, required: true, unique: true, trim: true },
    locationWard: { type: String, required: true, trim: true },
    county: { type: String, default: 'Nairobi', trim: true },
    countyCode: { type: String, default: '', trim: true },
    registrySequence: { type: Number, default: null },
    landUse: {
        type: String,
        enum: ['Residential', 'Commercial', 'Agricultural', 'Mixed-Use'],
        default: 'Residential'
    },
    tenureType: {
        type: String,
        enum: ['Freehold', 'Leasehold'],
        default: 'Freehold'
    },
    leaseTermYears: { type: Number, default: null },
    deedPlanNumber: { type: String, default: '', trim: true },
    registeredOwnerName: { type: String, default: '', trim: true },
    ownerIdNumber: { type: String, default: '', trim: true },
    encumbrances: {
        type: String,
        default: 'NIL — No registered encumbrances',
        trim: true,
        maxlength: 1000
    },
    sizeAcres: { type: Number, required: true, min: 0.01 },
    listingPrice: { type: Number, required: true, min: 1 },
    additionalNotes: { type: String, default: '', maxlength: 2000, trim: true },
    coordinates: {
        lat: { type: Number, default: null },
        lng: { type: Number, default: null }
    },
    coverImage: { type: String, default: '' },
    propertyImages: { type: [String], default: [] },
    currentOwnerID: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: {
        type: String,
        enum: ['Draft', 'Pending', 'Verified', 'Rejected'],
        default: 'Pending'
    },
    deedDocument: { type: String, default: '' },
    deedFileName: { type: String, default: '' },
    deedMimeType: { type: String, default: '' },
    deedFingerprint: { type: String, default: '' },
    certificateNumber: { type: String, default: '', trim: true },
    issuedByRegistrar: { type: Boolean, default: false },
    isListedForSale: { type: Boolean, default: true },
    issuedAt: { type: Date },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    verifiedAt: { type: Date },
    reviewedAt: { type: Date },
    rejectionCategory: { type: String, default: '', trim: true },
    rejectionReason: { type: String, default: '', trim: true }
}, { timestamps: true });

PropertySchema.index({ status: 1 });
PropertySchema.index({ currentOwnerID: 1 });
PropertySchema.index({ locationWard: 1 });
PropertySchema.index({ county: 1, registrySequence: -1 });

module.exports = mongoose.model('Property', PropertySchema);
