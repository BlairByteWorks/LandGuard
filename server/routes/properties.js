const express = require('express');
const mongoose = require('mongoose');
const Property = require('../models/Property');
const User = require('../models/User');
const HistoryLog = require('../models/HistoryLog');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { escapeRegex, validateDeedDocument, computeTrustScore, maskOwnerIdNumber } = require('../utils/validators');
const { KENYAN_WARD_BENCHMARKS, getValuation, triggerRetrain } = require('../utils/aiClient');
const {
    generateCertificateNumber,
    computeFingerprint,
    buildOfficialDeedSvg
} = require('../utils/deedCertificate');
const {
    KENYA_COUNTIES,
    getCountyByName,
    getCountiesByRegion,
    getWardEntriesForCounty,
    getSubCountiesForCounty,
    normalizeWardName,
    isWithinKenyaBounds,
    validateCoordinatesForCounty,
    resolveKenyaCoordinates,
    resolveDefaultPropertyImage,
    sanitizePropertyImages
} = require('../utils/kenyaLocations');

const router = express.Router();

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const SELLER_LISTED_CLAUSE = {
    $or: [
        { isListedForSale: true },
        { isListedForSale: { $exists: false }, issuedByRegistrar: { $ne: true } }
    ]
};

const resolveCoordinatesPayload = (coords, locationWard, county) => {
    if (coords && isWithinKenyaBounds(coords.lat, coords.lng)) {
        return {
            lat: Number(Number(coords.lat).toFixed(6)),
            lng: Number(Number(coords.lng).toFixed(6))
        };
    }
    const resolved = resolveKenyaCoordinates(locationWard, county);
    return { lat: resolved.lat, lng: resolved.lng };
};

const mapPropertyListSummary = (doc, { exposeSensitiveId = false } = {}) => {
    const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
    obj.hasDeed = Boolean(obj.deedFileName || obj.deedMimeType);
    obj.ownerDisplayName = obj.registeredOwnerName || obj.currentOwnerID?.name || 'Verified Owner';
    if (!exposeSensitiveId && obj.ownerIdNumber) {
        obj.ownerIdNumber = maskOwnerIdNumber(obj.ownerIdNumber);
    }
    if (!obj.county) {
        obj.county = resolveKenyaCoordinates(obj.locationWard, obj.county).county || 'Nairobi';
    }
    if (!obj.landUse) {
        obj.landUse = 'Residential';
    }
    if (!obj.coordinates || !isWithinKenyaBounds(obj.coordinates.lat, obj.coordinates.lng)) {
        const resolved = resolveKenyaCoordinates(obj.locationWard, obj.county);
        obj.coordinates = { lat: resolved.lat, lng: resolved.lng };
    }
    const existingImages = Array.isArray(obj.propertyImages) ? obj.propertyImages.filter(Boolean) : [];
    const fallbackImg = resolveDefaultPropertyImage(obj);
    obj.coverImage = obj.coverImage || existingImages[0] || fallbackImg;
    obj.propertyImages = existingImages.length > 0 ? existingImages : [obj.coverImage];
    obj.isListedForSale = obj.isListedForSale !== undefined ? Boolean(obj.isListedForSale) : !obj.issuedByRegistrar;
    delete obj.deedDocument;
    return obj;
};

const buildRegionOrCountyClause = (county, region) => {
    if (county && String(county).trim()) {
        return {
            county: { $regex: new RegExp(`^${escapeRegex(String(county).trim())}$`, 'i') }
        };
    }
    if (region && String(region).trim() && String(region).trim() !== 'All Kenya') {
        const names = getCountiesByRegion(String(region).trim()).map(
            (c) => new RegExp(`^${escapeRegex(c.name)}$`, 'i')
        );
        if (names.length > 0) {
            return { county: { $in: names } };
        }
    }
    return null;
};

// Public verified properties endpoint
router.get('/public', async (req, res) => {
    try {
        const {
            search = '',
            location = '',
            county = '',
            region = '',
            landUse = '',
            minPrice,
            maxPrice,
            minSize,
            maxSize,
            sort = 'newest',
            limit = 50
        } = req.query;

        const andClauses = [SELLER_LISTED_CLAUSE];
        const regionClause = buildRegionOrCountyClause(county, region);
        if (regionClause) andClauses.push(regionClause);

        const filter = { status: 'Verified', $and: andClauses };

        if (search && String(search).trim()) {
            const safePattern = new RegExp(escapeRegex(String(search).trim()), 'i');
            filter.$or = [
                { titleNumber: safePattern },
                { locationWard: safePattern },
                { county: safePattern },
                { deedPlanNumber: safePattern }
            ];
        }

        if (location && String(location).trim()) {
            filter.locationWard = { $regex: new RegExp(escapeRegex(String(location).trim()), 'i') };
        }

        if (landUse && String(landUse).trim()) {
            filter.landUse = String(landUse).trim();
        }

        if (minPrice || maxPrice) {
            filter.listingPrice = {};
            if (minPrice && Number.isFinite(Number(minPrice))) filter.listingPrice.$gte = Number(minPrice);
            if (maxPrice && Number.isFinite(Number(maxPrice))) filter.listingPrice.$lte = Number(maxPrice);
        }

        if (minSize || maxSize) {
            filter.sizeAcres = {};
            if (minSize && Number.isFinite(Number(minSize))) filter.sizeAcres.$gte = Number(minSize);
            if (maxSize && Number.isFinite(Number(maxSize))) filter.sizeAcres.$lte = Number(maxSize);
        }

        const sortMap = {
            newest: { verifiedAt: -1, updatedAt: -1 },
            price_asc: { listingPrice: 1 },
            price_desc: { listingPrice: -1 },
            size_desc: { sizeAcres: -1 }
        };

        const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 100);
        const properties = await Property.find(filter)
            .select('-deedDocument')
            .populate('currentOwnerID', 'name')
            .sort(sortMap[sort] || sortMap.newest)
            .limit(safeLimit);

        return res.json(properties.map((doc) => mapPropertyListSummary(doc)));
    } catch (err) {
        return res.status(500).json({ message: 'Failed to load verified directory.', error: err.message });
    }
});

// Authenticated Buyer/Registrar marketplace: all non-Draft listings with verification status
router.get('/marketplace', authenticateToken, async (req, res) => {
    try {
        const {
            search = '',
            status = '',
            location = '',
            county = '',
            region = '',
            landUse = '',
            tenureType = '',
            minPrice,
            maxPrice,
            sort = 'verified_first',
            limit = 100
        } = req.query;

        const allowedStatuses = ['Verified', 'Pending', 'Rejected'];
        const isRegistrar = req.user.role === 'Registrar';
        const andClauses = [];
        if (!isRegistrar) {
            andClauses.push(SELLER_LISTED_CLAUSE);
        }
        const regionClause = buildRegionOrCountyClause(county, region);
        if (regionClause) {
            andClauses.push(regionClause);
        }

        const filter = {
            status: !isRegistrar
                ? 'Verified'
                : (status && allowedStatuses.includes(String(status))
                    ? String(status)
                    : { $in: allowedStatuses })
        };
        if (andClauses.length > 0) {
            filter.$and = andClauses;
        }

        if (search && String(search).trim()) {
            const safePattern = new RegExp(escapeRegex(String(search).trim()), 'i');
            filter.$or = [
                { titleNumber: safePattern },
                { locationWard: safePattern },
                { county: safePattern },
                { deedPlanNumber: safePattern },
                { registeredOwnerName: safePattern },
                { certificateNumber: safePattern }
            ];
        }

        if (location && String(location).trim()) {
            filter.locationWard = { $regex: new RegExp(escapeRegex(String(location).trim()), 'i') };
        }

        if (landUse && String(landUse).trim()) {
            filter.landUse = String(landUse).trim();
        }

        if (tenureType && String(tenureType).trim()) {
            filter.tenureType = String(tenureType).trim();
        }

        if (minPrice || maxPrice) {
            filter.listingPrice = {};
            if (minPrice && Number.isFinite(Number(minPrice))) filter.listingPrice.$gte = Number(minPrice);
            if (maxPrice && Number.isFinite(Number(maxPrice))) filter.listingPrice.$lte = Number(maxPrice);
        }

        const sortMap = {
            verified_first: { updatedAt: -1 },
            newest: { createdAt: -1 },
            price_asc: { listingPrice: 1 },
            price_desc: { listingPrice: -1 },
            size_desc: { sizeAcres: -1 }
        };

        const safeLimit = Math.min(Math.max(Number(limit) || 100, 1), 200);
        const docs = await Property.find(filter)
            .select('-deedDocument')
            .populate('currentOwnerID', 'name email')
            .populate('verifiedBy', 'name')
            .sort(sortMap[sort] || sortMap.newest)
            .limit(safeLimit);

        let items = docs.map((doc) =>
            mapPropertyListSummary(doc, { exposeSensitiveId: req.user.role === 'Registrar' })
        );
        if (sort === 'verified_first') {
            const rank = { Verified: 0, Pending: 1, Rejected: 2 };
            items = items.sort((a, b) => (rank[a.status] ?? 9) - (rank[b.status] ?? 9));
        }

        return res.json(items);
    } catch (err) {
        return res.status(500).json({ message: 'Failed to load marketplace listings.', error: err.message });
    }
});

// Authenticated user's personal shortlist ("My Interested Properties")
router.get('/saved', authenticateToken, async (req, res) => {
    try {
        const user = await User.findById(req.user.id).populate({
            path: 'savedProperties',
            select: '-deedDocument',
            populate: [
                { path: 'currentOwnerID', select: 'name email' },
                { path: 'verifiedBy', select: 'name' }
            ]
        });

        if (!user) {
            return res.status(404).json({ message: 'User not found.' });
        }

        const exposeSensitiveId = req.user.role === 'Registrar';
        const properties = (user.savedProperties || [])
            .filter((prop) => prop && prop.status !== 'Draft')
            .map((doc) => mapPropertyListSummary(doc, { exposeSensitiveId }));

        return res.json({
            savedIds: properties.map((p) => String(p._id)),
            properties
        });
    } catch (err) {
        return res.status(500).json({ message: 'Failed to load saved properties.', error: err.message });
    }
});

// Toggle property membership in personal shortlist
router.post('/saved/:id', authenticateToken, async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: 'Invalid property ID.' });
        }

        const property = await Property.findById(req.params.id).select('_id status titleNumber');
        if (!property || property.status === 'Draft') {
            return res.status(404).json({ message: 'Property not found.' });
        }

        const user = await User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({ message: 'User not found.' });
        }

        const targetId = String(property._id);
        const existingList = (user.savedProperties || []).map((id) => String(id));
        const alreadySaved = existingList.includes(targetId);

        if (alreadySaved) {
            user.savedProperties = (user.savedProperties || []).filter((id) => String(id) !== targetId);
        } else {
            user.savedProperties = [
                property._id,
                ...(user.savedProperties || []).filter((id) => String(id) !== targetId)
            ].slice(0, 50);
        }

        await user.save();

        return res.json({
            saved: !alreadySaved,
            savedIds: user.savedProperties.map((id) => String(id)),
            message: !alreadySaved
                ? `${property.titleNumber} added to My Interested Properties.`
                : `${property.titleNumber} removed from My Interested Properties.`
        });
    } catch (err) {
        return res.status(500).json({ message: 'Failed to update saved properties.', error: err.message });
    }
});

// Ward locations & 47-county nationwide statistics
router.get('/locations', async (_req, res) => {
    try {
        const verifiedProps = await Property.find({ status: 'Verified' })
            .select('locationWard county sizeAcres listingPrice');

        const wardStats = {};
        for (const [ward, avgRate] of Object.entries(KENYAN_WARD_BENCHMARKS)) {
            const resolved = resolveKenyaCoordinates(ward, '');
            wardStats[ward] = {
                location: ward,
                county: resolved.county || '',
                avgPricePerAcre: avgRate,
                verifiedCount: 0
            };
        }

        const countyStats = {};
        for (const c of KENYA_COUNTIES) {
            countyStats[c.name.toLowerCase()] = {
                code: c.code,
                name: c.name,
                region: c.region,
                capital: c.capital,
                benchmarkPerAcre: c.benchmarkPerAcre,
                avgPricePerAcre: c.benchmarkPerAcre,
                verifiedCount: 0,
                wards: c.wards,
                wardsCount: getWardEntriesForCounty(c.name).length,
                subCountiesCount: getSubCountiesForCounty(c.name).length
            };
        }

        for (const prop of verifiedProps) {
            const ward = prop.locationWard;
            const rate = prop.sizeAcres > 0 ? prop.listingPrice / prop.sizeAcres : 0;
            const resolvedCounty = prop.county
                ? String(prop.county).trim()
                : resolveKenyaCoordinates(ward, '').county;

            if (!wardStats[ward]) {
                wardStats[ward] = {
                    location: ward,
                    county: resolvedCounty || '',
                    avgPricePerAcre: Math.round(rate),
                    verifiedCount: 1
                };
            } else {
                const prevCount = wardStats[ward].verifiedCount;
                const nextCount = prevCount + 1;
                if (prevCount === 0) {
                    wardStats[ward].avgPricePerAcre = Math.round(rate);
                } else {
                    wardStats[ward].avgPricePerAcre = Math.round(
                        (wardStats[ward].avgPricePerAcre * prevCount + rate) / nextCount
                    );
                }
                wardStats[ward].verifiedCount = nextCount;
            }

            const cKey = String(resolvedCounty || '').toLowerCase();
            if (countyStats[cKey]) {
                const prevC = countyStats[cKey].verifiedCount;
                const nextC = prevC + 1;
                if (rate > 0) {
                    countyStats[cKey].avgPricePerAcre = prevC === 0
                        ? Math.round(rate)
                        : Math.round((countyStats[cKey].avgPricePerAcre * prevC + rate) / nextC);
                }
                countyStats[cKey].verifiedCount = nextC;
            }
        }

        const locations = Object.values(wardStats).sort((a, b) => a.location.localeCompare(b.location));
        const counties = Object.values(countyStats).sort((a, b) => a.code.localeCompare(b.code));
        return res.json({ locations, counties });
    } catch (err) {
        return res.status(500).json({ message: 'Failed to load locations.', error: err.message });
    }
});

// Registrar: Registered users directory for deed issuance & transfers
router.get('/users/directory', authenticateToken, requireRole('Registrar'), async (_req, res) => {
    try {
        const users = await User.find({ role: { $in: ['Buyer', 'Seller'] } })
            .select('_id name email role')
            .sort({ name: 1 });
        return res.json({ users });
    } catch (err) {
        return res.status(500).json({ message: 'Failed to load users directory.', error: err.message });
    }
});

// Seller: Create listing (Draft or Pending)
router.post('/add', authenticateToken, requireRole('Seller'), async (req, res) => {
    try {
        const {
            titleNumber,
            locationWard,
            county,
            landUse,
            tenureType,
            leaseTermYears,
            deedPlanNumber,
            ownerIdNumber,
            encumbrances,
            sizeAcres,
            listingPrice,
            additionalNotes,
            deedDocument,
            deedFileName,
            isDraft,
            coordinates,
            propertyImages,
            coverImage
        } = req.body || {};

        if (!titleNumber || !String(titleNumber).trim()) {
            return res.status(400).json({ message: 'Title Number is required.' });
        }
        if (!locationWard || !String(locationWard).trim()) {
            return res.status(400).json({ message: 'Location / Ward is required.' });
        }

        const numericSize = Number(sizeAcres);
        const numericPrice = Number(listingPrice);
        if (!Number.isFinite(numericSize) || numericSize <= 0) {
            return res.status(400).json({ message: 'Size in acres must be greater than 0.' });
        }
        if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
            return res.status(400).json({ message: 'Asking price must be greater than 0.' });
        }

        const targetStatus = isDraft ? 'Draft' : 'Pending';
        let deedMimeType = '';
        let deedFingerprint = '';

        if (deedDocument) {
            const check = validateDeedDocument(deedDocument);
            if (!check.valid) {
                return res.status(400).json({ message: check.message });
            }
            deedMimeType = check.mimeType;
            deedFingerprint = computeFingerprint(deedDocument);
        } else if (!isDraft) {
            return res.status(400).json({ message: 'Please upload a valid Title Deed document (PDF or image) before submitting.' });
        }

        const cleanTenure = tenureType === 'Leasehold' ? 'Leasehold' : 'Freehold';
        const parsedLease = cleanTenure === 'Leasehold' && Number(leaseTermYears) > 0
            ? Number(leaseTermYears)
            : null;
        const resolvedCoords = resolveCoordinatesPayload(coordinates, locationWard, county);
        const rawCounty = (county && String(county).trim())
            ? String(county).trim()
            : (resolveKenyaCoordinates(locationWard, county).county || 'Nairobi');
        const derivedCounty = getCountyByName(rawCounty)?.name || rawCounty;
        const normalizedWard = normalizeWardName(locationWard, derivedCounty);
        const sanitizedImages = sanitizePropertyImages(propertyImages);
        const explicitCover = coverImage && sanitizePropertyImages([coverImage])[0]
            ? sanitizePropertyImages([coverImage])[0]
            : (sanitizedImages[0] || '');
        const autoImage = resolveDefaultPropertyImage({
            titleNumber,
            locationWard: normalizedWard,
            county: derivedCounty,
            landUse: landUse || 'Residential'
        });
        const resolvedCover = explicitCover || autoImage;
        const finalImages = sanitizedImages.length > 0 ? sanitizedImages : [resolvedCover];

        const newProperty = new Property({
            titleNumber: String(titleNumber).trim().toUpperCase(),
            locationWard: normalizedWard,
            county: derivedCounty,
            landUse: landUse || 'Residential',
            tenureType: cleanTenure,
            leaseTermYears: parsedLease,
            deedPlanNumber: deedPlanNumber ? String(deedPlanNumber).trim().toUpperCase() : '',
            ownerIdNumber: ownerIdNumber ? String(ownerIdNumber).trim() : '',
            encumbrances: encumbrances ? String(encumbrances).trim() : 'NIL — No registered encumbrances',
            sizeAcres: numericSize,
            listingPrice: numericPrice,
            additionalNotes: additionalNotes ? String(additionalNotes).trim() : '',
            coordinates: resolvedCoords,
            coverImage: resolvedCover,
            propertyImages: finalImages,
            deedDocument: deedDocument || '',
            deedFileName: deedFileName ? String(deedFileName).trim() : '',
            deedMimeType,
            deedFingerprint,
            registeredOwnerName: req.user.name || '',
            currentOwnerID: req.user.id,
            status: targetStatus,
            isListedForSale: !isDraft
        });

        await newProperty.save();

        if (targetStatus === 'Pending') {
            await HistoryLog.create({
                propertyId: newProperty._id,
                eventType: 'Submitted',
                transferDate: new Date(),
                previousOwner: 'Registry Filing',
                newOwner: req.user.name || 'Property Seller',
                verifiedBy: 'Pending Registrar Review',
                notes: 'Title deed uploaded and submitted for verification.'
            });
        }

        return res.status(201).json({
            message: isDraft
                ? 'Listing saved as draft.'
                : 'Property successfully submitted for registrar verification!',
            property: mapPropertyListSummary(newProperty)
        });
    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({ message: 'This Title Number is already registered in LandGuard.' });
        }
        return res.status(500).json({ message: 'Failed to create property listing.', error: err.message });
    }
});

const computeNextCountySequence = async (countyName) => {
    const countyInfo = getCountyByName(countyName);
    if (!countyInfo) return null;

    const countyRegex = new RegExp(`^${escapeRegex(countyInfo.name)}$`, 'i');
    const existingDocs = await Property.find({ county: countyRegex })
        .select('titleNumber registrySequence createdAt')
        .sort({ registrySequence: -1, createdAt: -1 });

    let lastSequence = existingDocs.length;
    let lastTitleNumber = existingDocs[0]?.titleNumber || '';
    const seqRegex = new RegExp(
        `^LR-${escapeRegex(countyInfo.code)}/${escapeRegex(countyInfo.abbr)}/(\\d+)$`,
        'i'
    );

    for (const doc of existingDocs) {
        const seqVal = Number(doc.registrySequence);
        if (Number.isFinite(seqVal) && seqVal > lastSequence) {
            lastSequence = seqVal;
            lastTitleNumber = doc.titleNumber || lastTitleNumber;
        }
        const match = seqRegex.exec(String(doc.titleNumber || ''));
        if (match) {
            const parsed = Number(match[1]);
            if (Number.isFinite(parsed) && parsed > lastSequence) {
                lastSequence = parsed;
                lastTitleNumber = doc.titleNumber;
            }
        }
    }

    let nextSequence = lastSequence + 1;
    const year = new Date().getFullYear();

    for (let attempt = 0; attempt < 25; attempt += 1) {
        const paddedCandidate = String(nextSequence).padStart(5, '0');
        const candidateTitle = `LR-${countyInfo.code}/${countyInfo.abbr}/${paddedCandidate}`;
        const clash = await Property.exists({ titleNumber: candidateTitle });
        if (!clash) break;
        nextSequence += 1;
    }

    const paddedSeq = String(nextSequence).padStart(5, '0');
    return {
        county: countyInfo.name,
        countyCode: countyInfo.code,
        countyAbbr: countyInfo.abbr,
        region: countyInfo.region,
        lastSequence,
        lastTitleNumber,
        nextSequence,
        titleNumber: `LR-${countyInfo.code}/${countyInfo.abbr}/${paddedSeq}`,
        deedPlanNumber: `DP-${countyInfo.code}-${year}-${paddedSeq}`,
        certificateNumber: `LG-${countyInfo.code}-${year}-${paddedSeq}`,
        bounds: countyInfo.bounds,
        center: { lat: countyInfo.lat, lng: countyInfo.lng }
    };
};

// Registrar: Next automated county-ordered sequence numbers
router.get('/registrar-next-sequence', authenticateToken, requireRole('Registrar'), async (req, res) => {
    try {
        const requestedCounty = String(req.query.county || 'Nairobi').trim();
        const countyInfo = getCountyByName(requestedCounty);
        if (!countyInfo) {
            return res.status(400).json({ message: 'Please select a valid Kenyan county (001–047).' });
        }

        const seqPayload = await computeNextCountySequence(countyInfo.name);
        return res.json(seqPayload);
    } catch (err) {
        return res.status(500).json({ message: 'Failed to calculate next county registration sequence.', error: err.message });
    }
});

// Registrar: Direct Property Registration & Official Sealed Title Deed Issuance
router.post('/registrar-issue', authenticateToken, requireRole('Registrar'), async (req, res) => {
    try {
        const {
            locationWard,
            county,
            landUse,
            tenureType,
            leaseTermYears,
            sizeAcres,
            listingPrice,
            ownerId,
            ownerEmail,
            ownerName,
            ownerIdNumber,
            encumbrances,
            additionalNotes,
            coordinates,
            propertyImages,
            coverImage
        } = req.body || {};

        const countyInfo = getCountyByName(county || resolveKenyaCoordinates(locationWard, county).county);
        if (!countyInfo) {
            return res.status(400).json({ message: 'Please select a valid Kenyan county (001–047).' });
        }

        if (!locationWard || !String(locationWard).trim()) {
            return res.status(400).json({ message: 'Registration Section / Ward is required.' });
        }

        const numericSize = Number(sizeAcres);
        const numericPrice = Number(listingPrice);
        if (!Number.isFinite(numericSize) || numericSize <= 0) {
            return res.status(400).json({ message: 'Parcel size in acres must be greater than 0.' });
        }
        if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
            return res.status(400).json({ message: 'Assessed / Listing value must be greater than 0.' });
        }

        let targetOwner = null;
        if (ownerId && isValidObjectId(ownerId)) {
            targetOwner = await User.findById(ownerId).select('_id name email');
        } else if (ownerEmail && String(ownerEmail).trim()) {
            targetOwner = await User.findOne({ email: String(ownerEmail).trim().toLowerCase() }).select('_id name email');
        }

        const resolvedOwnerId = targetOwner ? targetOwner._id : req.user.id;
        const resolvedOwnerName = String(ownerName || targetOwner?.name || '').trim();
        if (!resolvedOwnerName) {
            return res.status(400).json({ message: 'Registered Proprietor Name is required.' });
        }

        const cleanCounty = countyInfo.name;
        const cleanWard = normalizeWardName(locationWard, cleanCounty);

        const hasExplicitCoords = coordinates && coordinates.lat != null && coordinates.lng != null;
        const candidateCoords = hasExplicitCoords
            ? coordinates
            : resolveKenyaCoordinates(cleanWard, cleanCounty);
        const coordCheck = validateCoordinatesForCounty(candidateCoords.lat, candidateCoords.lng, cleanCounty);
        if (!coordCheck.valid) {
            return res.status(400).json({
                message: coordCheck.message,
                coordinateError: true,
                detectedCounty: coordCheck.detectedCounty,
                allowedBounds: coordCheck.bounds
            });
        }

        const resolvedCoords = { lat: coordCheck.lat, lng: coordCheck.lng };
        const seq = await computeNextCountySequence(cleanCounty);
        const cleanTitle = seq.titleNumber;
        const cleanDeedPlan = seq.deedPlanNumber;
        const certificateNumber = seq.certificateNumber;

        const cleanTenure = tenureType === 'Leasehold' ? 'Leasehold' : 'Freehold';
        const parsedLease = cleanTenure === 'Leasehold' && Number(leaseTermYears) > 0
            ? Number(leaseTermYears)
            : null;
        const cleanEncumbrances = encumbrances && String(encumbrances).trim()
            ? String(encumbrances).trim()
            : 'NIL — No registered encumbrances';
        const cleanOwnerIdNo = ownerIdNumber ? String(ownerIdNumber).trim() : 'Registry Verified';

        const now = new Date();
        const sanitizedImages = sanitizePropertyImages(propertyImages);
        const explicitCover = coverImage && sanitizePropertyImages([coverImage])[0]
            ? sanitizePropertyImages([coverImage])[0]
            : (sanitizedImages[0] || '');
        const autoImage = resolveDefaultPropertyImage({
            titleNumber: cleanTitle,
            locationWard: cleanWard,
            county: cleanCounty,
            landUse: landUse || 'Residential'
        });
        const resolvedCover = explicitCover || autoImage;
        const finalImages = sanitizedImages.length > 0 ? sanitizedImages : [resolvedCover];
        const deedFingerprint = computeFingerprint(
            `${cleanTitle}|${certificateNumber}|${resolvedOwnerName}|${numericAcresOrZero(numericSize)}|${now.toISOString()}`
        );

        const deedDocument = buildOfficialDeedSvg({
            titleNumber: cleanTitle,
            certificateNumber,
            county: cleanCounty,
            countyCode: seq.countyCode,
            registrySequence: seq.nextSequence,
            locationWard: cleanWard,
            tenureType: cleanTenure,
            leaseTermYears: parsedLease,
            landUse: landUse || 'Residential',
            sizeAcres: numericSize,
            listingPrice: numericPrice,
            deedPlanNumber: cleanDeedPlan,
            ownerName: resolvedOwnerName,
            ownerIdNumber: cleanOwnerIdNo,
            encumbrances: cleanEncumbrances,
            registrarName: req.user.name || 'Chief Land Registrar',
            issuedAt: now,
            deedFingerprint,
            coordinates: resolvedCoords
        });

        const newProperty = await Property.create({
            titleNumber: cleanTitle,
            locationWard: cleanWard,
            county: cleanCounty,
            countyCode: seq.countyCode,
            registrySequence: seq.nextSequence,
            landUse: landUse || 'Residential',
            tenureType: cleanTenure,
            leaseTermYears: parsedLease,
            deedPlanNumber: cleanDeedPlan,
            registeredOwnerName: resolvedOwnerName,
            ownerIdNumber: cleanOwnerIdNo,
            encumbrances: cleanEncumbrances,
            sizeAcres: numericSize,
            listingPrice: numericPrice,
            additionalNotes: additionalNotes ? String(additionalNotes).trim() : '',
            coordinates: resolvedCoords,
            coverImage: resolvedCover,
            propertyImages: finalImages,
            currentOwnerID: resolvedOwnerId,
            status: 'Verified',
            deedDocument,
            deedFileName: `${cleanTitle.replace(/[^A-Z0-9-]/gi, '-')}-official-deed.svg`,
            deedMimeType: 'image/svg+xml',
            deedFingerprint,
            certificateNumber,
            issuedByRegistrar: true,
            isListedForSale: false,
            issuedAt: now,
            verifiedBy: req.user.id,
            verifiedAt: now,
            reviewedAt: now
        });

        await HistoryLog.create({
            propertyId: newProperty._id,
            eventType: 'Issued',
            transferDate: now,
            previousOwner: `Republic of Kenya — ${cleanCounty} Land Registry`,
            newOwner: resolvedOwnerName,
            verifiedBy: `Registrar ${req.user.name || 'Admin'}`,
            notes: `Official Title Deed ${certificateNumber} (${cleanTitle}) registered in sequence #${String(seq.nextSequence).padStart(5, '0')}.`
        });

        triggerRetrain();

        const populated = await Property.findById(newProperty._id)
            .select('-deedDocument')
            .populate('currentOwnerID', 'name email')
            .populate('verifiedBy', 'name');

        return res.status(201).json({
            message: `Official Title Deed ${certificateNumber} registered and sealed. It will appear to buyers only when listed by its Seller.`,
            certificateNumber,
            property: mapPropertyListSummary(populated, { exposeSensitiveId: true })
        });
    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({ message: 'A property with this Title Number is already registered.' });
        }
        return res.status(500).json({ message: 'Failed to issue Title Deed.', error: err.message });
    }
});

function numericAcresOrZero(n) {
    return Number(n || 0).toFixed(4);
}

// Seller: Own listings (without Base64 deed payloads)
router.get('/me', authenticateToken, requireRole('Seller'), async (req, res) => {
    try {
        const myProperties = await Property.find({ currentOwnerID: req.user.id })
            .select('-deedDocument')
            .sort({ updatedAt: -1 });
        return res.json(myProperties.map((doc) => mapPropertyListSummary(doc, { exposeSensitiveId: true })));
    } catch (err) {
        return res.status(500).json({ message: 'Failed to fetch your properties.', error: err.message });
    }
});

// Registrar: Real dashboard statistics
router.get('/stats', authenticateToken, requireRole('Registrar'), async (_req, res) => {
    try {
        const startOfToday = new Date();
        startOfToday.setHours(0, 0, 0, 0);

        const [pendingCount, verifiedCount, rejectedCount, draftCount, issuedCount, reviewedToday, reviewedDocs, verifiedTotals] =
            await Promise.all([
                Property.countDocuments({ status: 'Pending' }),
                Property.countDocuments({ status: 'Verified' }),
                Property.countDocuments({ status: 'Rejected' }),
                Property.countDocuments({ status: 'Draft' }),
                Property.countDocuments({ issuedByRegistrar: true }),
                Property.countDocuments({
                    status: { $in: ['Verified', 'Rejected'] },
                    reviewedAt: { $gte: startOfToday }
                }),
                Property.find({
                    status: { $in: ['Verified', 'Rejected'] },
                    reviewedAt: { $ne: null }
                }).select('createdAt reviewedAt'),
                Property.aggregate([
                    { $match: { status: 'Verified' } },
                    { $group: { _id: null, totalValue: { $sum: '$listingPrice' } } }
                ])
            ]);

        let avgProcessingHours = 0;
        if (reviewedDocs.length > 0) {
            const totalHours = reviewedDocs.reduce((sum, doc) => {
                const diffMs = Math.max(0, new Date(doc.reviewedAt) - new Date(doc.createdAt));
                return sum + diffMs / (1000 * 60 * 60);
            }, 0);
            avgProcessingHours = Number((totalHours / reviewedDocs.length).toFixed(1));
        }

        return res.json({
            pendingCount,
            verifiedCount,
            rejectedCount,
            draftCount,
            issuedCount,
            totalListings: pendingCount + verifiedCount + rejectedCount,
            reviewedToday,
            avgProcessingHours,
            totalVerifiedValue: verifiedTotals[0]?.totalValue || 0
        });
    } catch (err) {
        return res.status(500).json({ message: 'Failed to compute registrar statistics.', error: err.message });
    }
});

// Registrar: Queues (lazy-loading deeds, RBAC protected)
const listByStatusForRegistrar = (status, sortField = { createdAt: -1 }) => async (_req, res) => {
    try {
        const properties = await Property.find({ status })
            .select('-deedDocument')
            .populate('currentOwnerID', 'name email')
            .populate('verifiedBy', 'name')
            .sort(sortField);
        return res.json(properties.map((doc) => mapPropertyListSummary(doc, { exposeSensitiveId: true })));
    } catch (err) {
        return res.status(500).json({ message: `Failed to fetch ${status.toLowerCase()} properties.`, error: err.message });
    }
};

router.get('/pending', authenticateToken, requireRole('Registrar'), listByStatusForRegistrar('Pending', { createdAt: -1 }));
router.get('/verified', authenticateToken, requireRole('Registrar'), listByStatusForRegistrar('Verified', { updatedAt: -1 }));
router.get('/rejected', authenticateToken, requireRole('Registrar'), listByStatusForRegistrar('Rejected', { updatedAt: -1 }));

// Registrar: Verify & Seal pending listing
router.put('/verify/:id', authenticateToken, requireRole('Registrar'), async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: 'Invalid property ID.' });
        }

        const existing = await Property.findById(req.params.id).populate('currentOwnerID', 'name email');
        if (!existing) {
            return res.status(404).json({ message: 'Property not found.' });
        }

        const now = new Date();
        existing.status = 'Verified';
        existing.verifiedBy = req.user.id;
        existing.verifiedAt = now;
        existing.reviewedAt = now;
        existing.rejectionCategory = '';
        existing.rejectionReason = '';
        if (!existing.certificateNumber) {
            existing.certificateNumber = generateCertificateNumber();
        }
        if (!existing.issuedAt) {
            existing.issuedAt = now;
        }
        if (!existing.deedFingerprint) {
            existing.deedFingerprint = computeFingerprint(
                existing.deedDocument || `${existing.titleNumber}|${existing.certificateNumber}|${now.toISOString()}`
            );
        }
        await existing.save();

        const ownerLabel = existing.registeredOwnerName || existing.currentOwnerID?.name || 'Property Seller';
        await HistoryLog.create({
            propertyId: existing._id,
            eventType: 'Verified',
            transferDate: now,
            previousOwner: ownerLabel,
            newOwner: ownerLabel,
            verifiedBy: `Registrar ${req.user.name || 'Admin'}`,
            notes: `Title deed verified & sealed (${existing.certificateNumber}).`
        });

        triggerRetrain();

        return res.json({
            message: `Property verified and sealed (${existing.certificateNumber})!`,
            property: mapPropertyListSummary(existing)
        });
    } catch (err) {
        return res.status(500).json({ message: 'Verification failed.', error: err.message });
    }
});

// Registrar: Reject property with mandatory category and detailed reason
router.put('/reject/:id', authenticateToken, requireRole('Registrar'), async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: 'Invalid property ID.' });
        }

        const hasCategoryProp = Object.prototype.hasOwnProperty.call(req.body || {}, 'category');
        const category = String(req.body?.category ?? '').trim();
        if (hasCategoryProp && !category) {
            return res.status(400).json({ message: 'Please select an official rejection ground.' });
        }
        const resolvedCategory = category || 'Registry Discrepancy';

        const reason = String(req.body?.reason || '').trim();
        if (reason.length < 15) {
            return res.status(400).json({
                message: 'A clear written rejection reason is required (at least 15 characters).'
            });
        }

        const existing = await Property.findById(req.params.id).populate('currentOwnerID', 'name email');
        if (!existing) {
            return res.status(404).json({ message: 'Property not found.' });
        }

        const now = new Date();
        existing.status = 'Rejected';
        existing.rejectionCategory = resolvedCategory;
        existing.rejectionReason = reason;
        existing.reviewedAt = now;
        existing.verifiedBy = req.user.id;
        await existing.save();

        const ownerLabel = existing.registeredOwnerName || existing.currentOwnerID?.name || 'Property Seller';
        await HistoryLog.create({
            propertyId: existing._id,
            eventType: 'Rejected',
            transferDate: now,
            previousOwner: ownerLabel,
            newOwner: ownerLabel,
            verifiedBy: `Registrar ${req.user.name || 'Admin'}`,
            notes: `[${resolvedCategory}] ${reason}`
        });

        return res.json({
            message: 'Property submission rejected with recorded reason.',
            property: mapPropertyListSummary(existing)
        });
    } catch (err) {
        return res.status(500).json({ message: 'Rejection failed.', error: err.message });
    }
});

// Registrar: Document or update official rejection reason on an existing Rejected submission
router.put('/reject/:id/reason', authenticateToken, requireRole('Registrar'), async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: 'Invalid property ID.' });
        }

        const category = String(req.body?.category || '').trim() || 'Registry Discrepancy';
        const reason = String(req.body?.reason || '').trim();
        if (reason.length < 15) {
            return res.status(400).json({
                message: 'A clear written rejection reason is required (at least 15 characters).'
            });
        }

        const existing = await Property.findById(req.params.id).populate('currentOwnerID', 'name email');
        if (!existing) {
            return res.status(404).json({ message: 'Property not found.' });
        }
        if (existing.status !== 'Rejected') {
            return res.status(400).json({ message: 'Rejection reason updates are only allowed on Rejected listings.' });
        }

        const now = new Date();
        existing.rejectionCategory = category;
        existing.rejectionReason = reason;
        existing.reviewedAt = existing.reviewedAt || now;
        existing.verifiedBy = req.user.id;
        await existing.save();

        const ownerLabel = existing.registeredOwnerName || existing.currentOwnerID?.name || 'Property Seller';
        await HistoryLog.create({
            propertyId: existing._id,
            eventType: 'Rejected',
            transferDate: now,
            previousOwner: ownerLabel,
            newOwner: ownerLabel,
            verifiedBy: `Registrar ${req.user.name || 'Admin'}`,
            notes: `Rejection reason documented — [${category}] ${reason}`
        });

        return res.json({
            message: 'Official rejection reason saved.',
            property: mapPropertyListSummary(existing)
        });
    } catch (err) {
        return res.status(500).json({ message: 'Failed to update rejection reason.', error: err.message });
    }
});

// Buyer / Auth: Search by Title Number for Trust Report
router.post('/search', authenticateToken, async (req, res) => {
    try {
        const rawTitle = req.body?.titleNumber;
        if (!rawTitle || typeof rawTitle !== 'string' || !rawTitle.trim()) {
            return res.status(400).json({ message: 'Please enter a Title Number to search.' });
        }

        const cleanTitle = rawTitle.trim();
        const property = await Property.findOne({
            titleNumber: { $regex: new RegExp(`^${escapeRegex(cleanTitle)}$`, 'i') }
        })
            .select('-deedDocument')
            .populate('currentOwnerID', 'name email')
            .populate('verifiedBy', 'name');

        if (!property) {
            return res.status(404).json({
                message: `No property with Title Number "${cleanTitle}" was found in the registry.`
            });
        }

        if (
            property.status === 'Draft' &&
            req.user.role !== 'Registrar' &&
            property.currentOwnerID?._id?.toString() !== req.user.id
        ) {
            return res.status(404).json({
                message: `No submitted property with Title Number "${cleanTitle}" was found in the registry.`
            });
        }

        const historyLogs = await HistoryLog.find({ propertyId: property._id }).sort({ transferDate: -1, createdAt: -1 });
        const valuation = await getValuation({
            sizeAcres: property.sizeAcres,
            locationWard: property.locationWard,
            county: property.county,
            landUse: property.landUse,
            askingPrice: property.listingPrice
        });
        const trust = computeTrustScore(property, valuation, historyLogs);

        User.findById(req.user.id).then((user) => {
            if (!user) return;
            const upperTitle = property.titleNumber.toUpperCase();
            user.searchHistory = (user.searchHistory || []).filter((t) => t.toUpperCase() !== upperTitle);
            user.searchHistory.unshift(upperTitle);
            user.searchHistory = user.searchHistory.slice(0, 8);
            return user.save();
        }).catch(() => {});

        const canViewSensitive = req.user.role === 'Registrar' || property.currentOwnerID?._id?.toString() === req.user.id;
        return res.json({
            overview: mapPropertyListSummary(property, { exposeSensitiveId: canViewSensitive }),
            chainOfCustody: historyLogs,
            valuation,
            trust
        });
    } catch (err) {
        return res.status(500).json({ message: 'Failed to generate Trust Report.', error: err.message });
    }
});

// Seller or Registrar: Ownership transfer
router.post('/transfer/:id', authenticateToken, requireRole('Registrar', 'Seller'), async (req, res) => {
    const propertyId = req.params.id;
    if (!isValidObjectId(propertyId)) {
        return res.status(400).json({ message: 'Invalid property ID.' });
    }

    const { newOwnerEmail, newOwnerId, notes } = req.body || {};
    if (!newOwnerEmail && !newOwnerId) {
        return res.status(400).json({ message: 'Target recipient email or user ID is required.' });
    }

    let session = null;
    let useTransaction = false;

    try {
        const property = await Property.findById(propertyId).populate('currentOwnerID', 'name email');
        if (!property) {
            return res.status(404).json({ message: 'Property not found.' });
        }

        if (req.user.role === 'Seller') {
            if (property.currentOwnerID?._id?.toString() !== req.user.id) {
                return res.status(403).json({ message: 'You can only transfer properties you currently own.' });
            }
            if (property.status !== 'Verified') {
                return res.status(400).json({ message: 'Only Verified properties can be transferred.' });
            }
        }

        const recipient = newOwnerId
            ? await User.findById(newOwnerId)
            : await User.findOne({ email: String(newOwnerEmail).trim().toLowerCase() });

        if (!recipient) {
            return res.status(404).json({ message: 'Recipient account not found. They must be registered on LandGuard first.' });
        }

        if (recipient._id.toString() === property.currentOwnerID?._id?.toString()) {
            return res.status(400).json({ message: 'Recipient is already the current registered owner.' });
        }

        const previousOwnerName = property.registeredOwnerName || property.currentOwnerID?.name || 'Previous Owner';
        const nextStatus = req.user.role === 'Registrar' ? 'Verified' : 'Pending';
        const verifierLabel = req.user.role === 'Registrar'
            ? `Registrar ${req.user.name || 'Admin'}`
            : `Seller Initiated (${req.user.name || 'Owner'})`;

        try {
            session = await mongoose.startSession();
            session.startTransaction();
            useTransaction = true;
        } catch {
            useTransaction = false;
        }

        const updateOpts = useTransaction ? { returnDocument: 'after', session } : { returnDocument: 'after' };
        const updatedProperty = await Property.findByIdAndUpdate(
            propertyId,
            {
                currentOwnerID: recipient._id,
                registeredOwnerName: recipient.name,
                status: nextStatus,
                ...(nextStatus === 'Verified' ? { verifiedBy: req.user.id, verifiedAt: new Date(), reviewedAt: new Date() } : {})
            },
            updateOpts
        ).select('-deedDocument').populate('currentOwnerID', 'name email');

        const transferLog = new HistoryLog({
            propertyId,
            eventType: 'Transferred',
            transferDate: new Date(),
            previousOwner: previousOwnerName,
            newOwner: recipient.name,
            verifiedBy: verifierLabel,
            notes: notes ? String(notes).trim() : `Ownership transferred to ${recipient.email}`
        });

        await transferLog.save(useTransaction ? { session } : undefined);

        if (useTransaction && session) {
            await session.commitTransaction();
            session.endSession();
        }

        return res.status(200).json({
            message: req.user.role === 'Registrar'
                ? 'Ownership transfer verified and Chain of Custody updated.'
                : 'Transfer initiated! Listing is now Pending Registrar confirmation.',
            property: mapPropertyListSummary(updatedProperty),
            newHistoryRecord: transferLog
        });
    } catch (err) {
        if (useTransaction && session) {
            await session.abortTransaction().catch(() => {});
            session.endSession();
        }
        return res.status(500).json({ message: 'Transfer failed.', error: err.message });
    }
});

// Lazy uploaded deed document fetch (Registrar or owning Seller)
router.get('/:id/deed', authenticateToken, requireRole('Registrar', 'Seller'), async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: 'Invalid property ID.' });
        }

        const property = await Property.findById(req.params.id)
            .select('titleNumber currentOwnerID deedDocument deedFileName deedMimeType');

        if (!property) {
            return res.status(404).json({ message: 'Property not found.' });
        }

        if (req.user.role === 'Seller' && property.currentOwnerID.toString() !== req.user.id) {
            return res.status(403).json({ message: 'You are not authorized to view this deed document.' });
        }

        if (!property.deedDocument) {
            return res.status(404).json({ message: 'No deed document is attached to this property.' });
        }

        return res.json({
            titleNumber: property.titleNumber,
            deedDocument: property.deedDocument,
            deedFileName: property.deedFileName || `${property.titleNumber}-deed`,
            deedMimeType: property.deedMimeType || ''
        });
    } catch (err) {
        return res.status(500).json({ message: 'Failed to load deed document.', error: err.message });
    }
});

// Structured Official Sealed Title Certificate payload (for Verified properties, or Registrar/owning Seller)
router.get('/:id/certificate', authenticateToken, async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: 'Invalid property ID.' });
        }

        const property = await Property.findById(req.params.id)
            .select('-deedDocument')
            .populate('currentOwnerID', 'name email')
            .populate('verifiedBy', 'name');

        if (!property) {
            return res.status(404).json({ message: 'Property not found.' });
        }

        const isOwner = property.currentOwnerID?._id?.toString() === req.user.id;
        const isRegistrar = req.user.role === 'Registrar';
        const canViewFullTitle = isRegistrar || isOwner;

        if (property.status !== 'Verified' && !canViewFullTitle) {
            return res.status(400).json({
                message: 'Official Registry Search Certificates are only available for Registrar-verified properties.'
            });
        }

        const certNo = property.certificateNumber || `LG-VER-${property._id.toString().slice(-6).toUpperCase()}`;
        const searchReference = `LG-SRCH-${property._id.toString().slice(-6).toUpperCase()}`;
        const ownerDisplay = property.registeredOwnerName || property.currentOwnerID?.name || 'Registered Proprietor';

        return res.json({
            id: property._id,
            documentType: canViewFullTitle ? 'title_deed' : 'official_search',
            isOfficialSearch: !canViewFullTitle,
            searchReference: canViewFullTitle ? '' : searchReference,
            searchIssuedAt: canViewFullTitle ? null : new Date(),
            requestedBy: canViewFullTitle ? '' : (req.user.name || 'Verified Buyer'),
            titleNumber: property.titleNumber,
            certificateNumber: certNo,
            county: property.county || 'Nairobi',
            countyCode: property.countyCode || getCountyByName(property.county)?.code || '',
            registrySequence: property.registrySequence ?? null,
            locationWard: property.locationWard,
            tenureType: property.tenureType || 'Freehold',
            leaseTermYears: property.leaseTermYears,
            landUse: property.landUse || 'Residential',
            sizeAcres: property.sizeAcres,
            listingPrice: property.listingPrice,
            deedPlanNumber: property.deedPlanNumber || 'N/A',
            ownerName: ownerDisplay,
            ownerEmail: canViewFullTitle ? (property.currentOwnerID?.email || '') : '',
            ownerIdNumber: canViewFullTitle
                ? (property.ownerIdNumber || 'Registry Verified')
                : maskOwnerIdNumber(property.ownerIdNumber),
            encumbrances: property.encumbrances || 'NIL — No registered encumbrances',
            status: property.status,
            verifiedAt: property.verifiedAt,
            issuedAt: property.issuedAt || property.verifiedAt || property.updatedAt,
            registrarName: property.verifiedBy?.name || 'Chief Land Registrar',
            deedFingerprint: property.deedFingerprint || computeFingerprint(`${property.titleNumber}|${certNo}|${ownerDisplay}`),
            issuedByRegistrar: Boolean(property.issuedByRegistrar),
            coordinates: isWithinKenyaBounds(property.coordinates?.lat, property.coordinates?.lng)
                ? property.coordinates
                : resolveKenyaCoordinates(property.locationWard, property.county)
        });
    } catch (err) {
        return res.status(500).json({ message: 'Failed to load official certificate.', error: err.message });
    }
});

// Seller: List or unlist an already Verified property on the Buyer marketplace
router.patch('/:id/listing-status', authenticateToken, requireRole('Seller'), async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: 'Invalid property ID.' });
        }

        const { isListedForSale } = req.body || {};
        if (typeof isListedForSale !== 'boolean') {
            return res.status(400).json({ message: 'isListedForSale must be true or false.' });
        }

        const property = await Property.findById(req.params.id);
        if (!property) {
            return res.status(404).json({ message: 'Property not found.' });
        }

        if (property.currentOwnerID.toString() !== req.user.id) {
            return res.status(403).json({ message: 'You can only change listing visibility for your own properties.' });
        }

        if (property.status !== 'Verified') {
            return res.status(400).json({
                message: 'Only Registrar-verified properties can be listed or unlisted on the Buyer marketplace.'
            });
        }

        property.isListedForSale = isListedForSale;
        await property.save();

        return res.json({
            message: isListedForSale
                ? 'Property is now live on the Buyer marketplace!'
                : 'Property unlisted from the Buyer marketplace (kept in Verified Registry).',
            property: mapPropertyListSummary(property, { exposeSensitiveId: true })
        });
    } catch (err) {
        return res.status(500).json({ message: 'Failed to update listing visibility.', error: err.message });
    }
});

// Seller: Edit Draft or Rejected listing (and optionally submit/resubmit)
router.put('/:id', authenticateToken, requireRole('Seller'), async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: 'Invalid property ID.' });
        }

        const property = await Property.findById(req.params.id);
        if (!property) {
            return res.status(404).json({ message: 'Property not found.' });
        }

        if (property.currentOwnerID.toString() !== req.user.id) {
            return res.status(403).json({ message: 'You can only edit your own listings.' });
        }

        if (!['Draft', 'Rejected'].includes(property.status)) {
            return res.status(400).json({ message: 'Only Draft or Rejected listings can be edited.' });
        }

        const {
            titleNumber,
            locationWard,
            county,
            landUse,
            tenureType,
            leaseTermYears,
            deedPlanNumber,
            ownerIdNumber,
            encumbrances,
            sizeAcres,
            listingPrice,
            additionalNotes,
            deedDocument,
            deedFileName,
            submitForVerification,
            coordinates,
            propertyImages,
            coverImage
        } = req.body || {};

        const prevStatus = property.status;

        if (titleNumber && String(titleNumber).trim()) {
            property.titleNumber = String(titleNumber).trim().toUpperCase();
        }
        if (county !== undefined) {
            const rawEditCounty = String(county || 'Nairobi').trim();
            property.county = getCountyByName(rawEditCounty)?.name || rawEditCounty;
        }
        if (locationWard && String(locationWard).trim()) {
            property.locationWard = normalizeWardName(locationWard, property.county);
        }
        if (landUse) {
            property.landUse = landUse;
        }
        if (tenureType) {
            property.tenureType = tenureType === 'Leasehold' ? 'Leasehold' : 'Freehold';
            property.leaseTermYears = property.tenureType === 'Leasehold' && Number(leaseTermYears) > 0
                ? Number(leaseTermYears)
                : null;
        }
        if (deedPlanNumber !== undefined) {
            property.deedPlanNumber = String(deedPlanNumber || '').trim().toUpperCase();
        }
        if (ownerIdNumber !== undefined) {
            property.ownerIdNumber = String(ownerIdNumber || '').trim();
        }
        if (encumbrances !== undefined) {
            property.encumbrances = String(encumbrances || 'NIL — No registered encumbrances').trim();
        }
        if (sizeAcres !== undefined) {
            const numericSize = Number(sizeAcres);
            if (!Number.isFinite(numericSize) || numericSize <= 0) {
                return res.status(400).json({ message: 'Size in acres must be greater than 0.' });
            }
            property.sizeAcres = numericSize;
        }
        if (listingPrice !== undefined) {
            const numericPrice = Number(listingPrice);
            if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
                return res.status(400).json({ message: 'Asking price must be greater than 0.' });
            }
            property.listingPrice = numericPrice;
        }
        if (additionalNotes !== undefined) {
            property.additionalNotes = String(additionalNotes || '').trim();
        }
        if (coordinates !== undefined) {
            property.coordinates = resolveCoordinatesPayload(
                coordinates,
                property.locationWard,
                property.county
            );
        }
        if (Array.isArray(propertyImages)) {
            const sanitizedImages = sanitizePropertyImages(propertyImages);
            property.propertyImages = sanitizedImages;
            property.coverImage = coverImage && sanitizePropertyImages([coverImage])[0]
                ? sanitizePropertyImages([coverImage])[0]
                : (sanitizedImages[0] || '');
        } else if (coverImage !== undefined) {
            property.coverImage = sanitizePropertyImages([coverImage])[0] || '';
        }

        if (deedDocument) {
            const check = validateDeedDocument(deedDocument);
            if (!check.valid) {
                return res.status(400).json({ message: check.message });
            }
            property.deedDocument = deedDocument;
            property.deedMimeType = check.mimeType;
            property.deedFingerprint = computeFingerprint(deedDocument);
            if (deedFileName) property.deedFileName = String(deedFileName).trim();
        }

        if (submitForVerification) {
            if (!property.deedDocument) {
                return res.status(400).json({ message: 'Please attach a Title Deed document before submitting.' });
            }
            property.status = 'Pending';
            property.isListedForSale = true;
            property.rejectionCategory = '';
            property.rejectionReason = '';
        } else {
            property.isListedForSale = false;
        }

        await property.save();

        if (submitForVerification) {
            await HistoryLog.create({
                propertyId: property._id,
                eventType: prevStatus === 'Rejected' ? 'Resubmitted' : 'Submitted',
                transferDate: new Date(),
                previousOwner: 'Property Seller',
                newOwner: req.user.name || 'Property Seller',
                verifiedBy: 'Pending Registrar Review',
                notes: prevStatus === 'Rejected'
                    ? 'Listing updated and resubmitted for verification.'
                    : 'Draft submitted for verification.'
            });
        }

        return res.json({
            message: submitForVerification ? 'Listing submitted for verification!' : 'Draft updated.',
            property: mapPropertyListSummary(property)
        });
    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({ message: 'Another property already uses that Title Number.' });
        }
        return res.status(500).json({ message: 'Failed to update listing.', error: err.message });
    }
});

// Seller: Delete Draft or Rejected listing
router.delete('/:id', authenticateToken, requireRole('Seller'), async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: 'Invalid property ID.' });
        }

        const property = await Property.findById(req.params.id);
        if (!property) {
            return res.status(404).json({ message: 'Property not found.' });
        }

        if (property.currentOwnerID.toString() !== req.user.id) {
            return res.status(403).json({ message: 'You can only delete your own listings.' });
        }

        if (!['Draft', 'Rejected'].includes(property.status)) {
            return res.status(400).json({ message: 'Only Draft or Rejected listings can be deleted.' });
        }

        await HistoryLog.deleteMany({ propertyId: property._id });
        await Property.findByIdAndDelete(property._id);

        return res.json({ message: 'Listing deleted successfully.' });
    } catch (err) {
        return res.status(500).json({ message: 'Failed to delete listing.', error: err.message });
    }
});

module.exports = router;
