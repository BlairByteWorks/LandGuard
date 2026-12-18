const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');

dotenv.config();

const User = require('./models/User');
const Property = require('./models/Property');
const HistoryLog = require('./models/HistoryLog');
const { computeFingerprint, buildOfficialDeedSvg } = require('./utils/deedCertificate');
const {
    normalizeWardName,
    resolveKenyaCoordinates,
    resolveDefaultPropertyImage
} = require('./utils/kenyaLocations');

const shouldReset = process.argv.includes('--reset');

const upsertUser = async ({ name, email, password, role }) => {
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    return User.findOneAndUpdate(
        { email: email.toLowerCase() },
        {
            name,
            email: email.toLowerCase(),
            password: hashedPassword,
            role,
            savedProperties: [],
            failedLoginAttempts: 0,
            isLocked: false,
            lockedAt: null
        },
        { upsert: true, returnDocument: 'after' }
    );
};

const seedDatabase = async () => {
    try {
        if (!process.env.MONGO_URI) {
            throw new Error('MONGO_URI is required in server/.env');
        }

        console.log('Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected successfully.');

        if (shouldReset) {
            console.log('\n[--reset] Clearing legacy properties, history logs, and non-Registrar test accounts...');
            const [deletedProps, deletedLogs, deletedUsers] = await Promise.all([
                Property.deleteMany({}),
                HistoryLog.deleteMany({}),
                User.deleteMany({ role: { $ne: 'Registrar' } })
            ]);
            await User.updateMany({ role: 'Registrar' }, { $set: { savedProperties: [] } });
            console.log(
                `Removed ${deletedProps.deletedCount} properties, ${deletedLogs.deletedCount} history logs, and ${deletedUsers.deletedCount} non-Registrar users.`
            );
        }

        const adminPassword = process.env.SEED_ADMIN_PASSWORD || '@AdminReg001';
        const registrar = await upsertUser({
            name: 'Tony B. Okwaro',
            email: 'admin@landguard.com',
            password: adminPassword,
            role: 'Registrar'
        });

        const seller = await upsertUser({
            name: 'Grace Wanjiku',
            email: 'grace.wanjiku@landguard.co.ke',
            password: 'Seller@2026',
            role: 'Seller'
        });

        const buyer = await upsertUser({
            name: 'David Ochieng',
            email: 'david.ochieng@landguard.co.ke',
            password: 'Buyer@2026',
            role: 'Buyer'
        });

        const sampleProperties = [
            {
                titleNumber: 'LR-047/NBO/00001',
                countyCode: '047',
                registrySequence: 1,
                locationWard: 'Kilimani',
                county: 'Nairobi',
                landUse: 'Residential',
                tenureType: 'Leasehold',
                leaseTermYears: 99,
                deedPlanNumber: 'DP-047-2026-00001',
                ownerIdNumber: 'KE-ID-31849201',
                encumbrances: 'NIL — No registered encumbrances',
                certificateNumber: 'LG-047-2026-00001',
                issuedByRegistrar: false,
                isListedForSale: true,
                coordinates: { lat: -1.283, lng: 36.787 },
                sizeAcres: 0.5,
                listingPrice: 22500000,
                additionalNotes: 'Prime serviced parcel off Argwings Kodhek Road with perimeter wall, borehole connection, and tarmac access.',
                status: 'Verified',
                verifiedBy: registrar._id,
                verifiedAt: new Date('2026-04-12T09:30:00Z'),
                issuedAt: new Date('2026-04-12T09:30:00Z'),
                reviewedAt: new Date('2026-04-12T09:30:00Z'),
                logs: [
                    {
                        eventType: 'Historical',
                        transferDate: new Date('2012-06-18'),
                        previousOwner: 'Republic of Kenya',
                        newOwner: 'Kariuki Holdings Ltd',
                        verifiedBy: 'Nairobi County Land Registry',
                        notes: 'Original 99-year leasehold grant issued.'
                    },
                    {
                        eventType: 'Transferred',
                        transferDate: new Date('2020-03-04'),
                        previousOwner: 'Kariuki Holdings Ltd',
                        newOwner: seller.name,
                        verifiedBy: 'Registrar Seal #NR-441',
                        notes: 'Stamp duty cleared and title transfer registered.'
                    },
                    {
                        eventType: 'Verified',
                        transferDate: new Date('2026-04-12'),
                        previousOwner: seller.name,
                        newOwner: seller.name,
                        verifiedBy: `Chief Registrar ${registrar.name}`,
                        notes: 'Digital deed verified against Nairobi County Registry.'
                    }
                ]
            },
            {
                titleNumber: 'LR-047/NBO/00002',
                countyCode: '047',
                registrySequence: 2,
                locationWard: 'Karen',
                county: 'Nairobi',
                landUse: 'Residential',
                tenureType: 'Freehold',
                deedPlanNumber: 'DP-047-2026-00002',
                ownerIdNumber: 'KE-ID-31849201',
                encumbrances: 'NIL — No registered encumbrances',
                certificateNumber: 'LG-047-2026-00002',
                issuedByRegistrar: false,
                isListedForSale: true,
                coordinates: { lat: -1.343, lng: 36.719 },
                sizeAcres: 1.0,
                listingPrice: 36500000,
                additionalNotes: 'Mature indigenous trees, red volcanic soil, and gated residential enclave near Hardy Shopping Centre.',
                status: 'Verified',
                verifiedBy: registrar._id,
                verifiedAt: new Date('2026-04-15T11:15:00Z'),
                issuedAt: new Date('2026-04-15T11:15:00Z'),
                reviewedAt: new Date('2026-04-15T11:15:00Z'),
                logs: [
                    {
                        eventType: 'Historical',
                        transferDate: new Date('2015-08-21'),
                        previousOwner: 'Karen Estates Ltd',
                        newOwner: seller.name,
                        verifiedBy: 'Nairobi County Land Registry',
                        notes: 'Freehold subdivision title deed issued.'
                    },
                    {
                        eventType: 'Verified',
                        transferDate: new Date('2026-04-15'),
                        previousOwner: seller.name,
                        newOwner: seller.name,
                        verifiedBy: `Chief Registrar ${registrar.name}`,
                        notes: 'Karen parcel beacons and freehold title verified & sealed.'
                    }
                ]
            },
            {
                titleNumber: 'LR-047/NBO/00003',
                countyCode: '047',
                registrySequence: 3,
                locationWard: 'Parklands/Highridge',
                county: 'Nairobi',
                landUse: 'Commercial',
                tenureType: 'Leasehold',
                leaseTermYears: 99,
                deedPlanNumber: 'DP-047-2026-00003',
                ownerIdNumber: 'KE-ID-31849201',
                encumbrances: 'NIL — No registered encumbrances',
                certificateNumber: 'LG-047-2026-00003',
                issuedByRegistrar: false,
                isListedForSale: true,
                coordinates: { lat: -1.26, lng: 36.801 },
                sizeAcres: 0.25,
                listingPrice: 16500000,
                additionalNotes: 'Zoned for mixed commercial development along Parklands / Westlands corridor with dual road frontage.',
                status: 'Verified',
                verifiedBy: registrar._id,
                verifiedAt: new Date('2026-04-18T14:20:00Z'),
                issuedAt: new Date('2026-04-18T14:20:00Z'),
                reviewedAt: new Date('2026-04-18T14:20:00Z'),
                logs: [
                    {
                        eventType: 'Submitted',
                        transferDate: new Date('2026-04-17'),
                        previousOwner: 'Registry Filing',
                        newOwner: seller.name,
                        verifiedBy: 'Seller Portal',
                        notes: 'Deed uploaded for verification.'
                    },
                    {
                        eventType: 'Verified',
                        transferDate: new Date('2026-04-18'),
                        previousOwner: seller.name,
                        newOwner: seller.name,
                        verifiedBy: `Chief Registrar ${registrar.name}`,
                        notes: 'Commercial zoning & leasehold deed validated.'
                    }
                ]
            },
            {
                titleNumber: 'LR-022/KBU/00001',
                countyCode: '022',
                registrySequence: 1,
                locationWard: 'Kahawa Wendani',
                county: 'Kiambu',
                landUse: 'Mixed-Use',
                tenureType: 'Freehold',
                deedPlanNumber: 'DP-022-2026-00001',
                ownerIdNumber: 'KE-ID-31849201',
                encumbrances: 'NIL — No registered encumbrances',
                certificateNumber: 'LG-022-2026-00001',
                issuedByRegistrar: false,
                isListedForSale: true,
                coordinates: { lat: -1.197, lng: 36.928 },
                sizeAcres: 0.5,
                listingPrice: 6800000,
                additionalNotes: 'Corner mixed-use plot 600m off Thika Superhighway with county sewer line & metered water.',
                status: 'Verified',
                verifiedBy: registrar._id,
                verifiedAt: new Date('2026-04-20T10:00:00Z'),
                issuedAt: new Date('2026-04-20T10:00:00Z'),
                reviewedAt: new Date('2026-04-20T10:00:00Z'),
                logs: [
                    {
                        eventType: 'Verified',
                        transferDate: new Date('2026-04-20'),
                        previousOwner: seller.name,
                        newOwner: seller.name,
                        verifiedBy: `Chief Registrar ${registrar.name}`,
                        notes: 'Kiambu County Registry records confirmed and sealed.'
                    }
                ]
            },
            {
                titleNumber: 'LR-016/MKS/00001',
                countyCode: '016',
                registrySequence: 1,
                locationWard: 'Syokimau-Mulolongo',
                county: 'Machakos',
                landUse: 'Residential',
                tenureType: 'Freehold',
                deedPlanNumber: 'DP-016-2026-00001',
                ownerIdNumber: 'KE-ID-31849201',
                encumbrances: 'NIL — No registered encumbrances',
                certificateNumber: '',
                issuedByRegistrar: false,
                isListedForSale: true,
                coordinates: { lat: -1.365, lng: 36.937 },
                sizeAcres: 0.25,
                listingPrice: 3200000,
                additionalNotes: 'Quarter-acre residential plot near Syokimau SGR terminus awaiting Chief Registrar verification.',
                status: 'Pending',
                logs: [
                    {
                        eventType: 'Submitted',
                        transferDate: new Date('2026-05-02'),
                        previousOwner: 'Registry Filing',
                        newOwner: seller.name,
                        verifiedBy: 'Pending Registrar Review',
                        notes: 'Awaiting Machakos Lands Registry cross-check.'
                    }
                ]
            },
            {
                titleNumber: 'LR-001/MSA/00001',
                countyCode: '001',
                registrySequence: 1,
                locationWard: 'Bamburi',
                county: 'Mombasa',
                landUse: 'Residential',
                tenureType: 'Freehold',
                deedPlanNumber: 'DP-001-2026-00001',
                ownerIdNumber: 'KE-ID-31849201',
                encumbrances: 'NIL — No registered encumbrances',
                certificateNumber: 'LG-001-2026-00001',
                issuedByRegistrar: false,
                isListedForSale: true,
                coordinates: { lat: -3.976, lng: 39.711 },
                sizeAcres: 0.5,
                listingPrice: 18500000,
                additionalNotes: 'Serviced coral-walled coastal residential parcel in Bamburi, Kisauni with beacon survey confirmed.',
                status: 'Verified',
                verifiedBy: registrar._id,
                verifiedAt: new Date('2026-05-04T10:15:00Z'),
                issuedAt: new Date('2026-05-04T10:15:00Z'),
                reviewedAt: new Date('2026-05-04T10:15:00Z'),
                logs: [
                    {
                        eventType: 'Historical',
                        transferDate: new Date('2016-09-12'),
                        previousOwner: 'Coastal Freehold Estates Ltd',
                        newOwner: seller.name,
                        verifiedBy: 'Mombasa County Registry',
                        notes: 'Freehold residential grant registered cleanly.'
                    },
                    {
                        eventType: 'Verified',
                        transferDate: new Date('2026-05-04'),
                        previousOwner: seller.name,
                        newOwner: seller.name,
                        verifiedBy: `Chief Registrar ${registrar.name}`,
                        notes: 'Verified against Mombasa County Registry records and sealed.'
                    }
                ]
            },
            {
                titleNumber: 'LR-002/KWL/00001',
                countyCode: '002',
                registrySequence: 1,
                locationWard: 'Ukunda',
                county: 'Kwale',
                landUse: 'Commercial',
                tenureType: 'Leasehold',
                leaseTermYears: 99,
                deedPlanNumber: 'DP-002-2026-00001',
                ownerIdNumber: 'KE-ID-31849201',
                encumbrances: 'NIL — No registered encumbrances',
                certificateNumber: 'LG-002-2026-00001',
                issuedByRegistrar: false,
                isListedForSale: true,
                coordinates: { lat: -4.312, lng: 39.558 },
                sizeAcres: 0.75,
                listingPrice: 14500000,
                additionalNotes: 'Commercial hospitality parcel along Diani–Ukunda corridor with NEMA & county access clearance.',
                status: 'Verified',
                verifiedBy: registrar._id,
                verifiedAt: new Date('2026-05-06T09:00:00Z'),
                issuedAt: new Date('2026-05-06T09:00:00Z'),
                reviewedAt: new Date('2026-05-06T09:00:00Z'),
                logs: [
                    {
                        eventType: 'Verified',
                        transferDate: new Date('2026-05-06'),
                        previousOwner: seller.name,
                        newOwner: seller.name,
                        verifiedBy: `Chief Registrar ${registrar.name}`,
                        notes: 'Kwale County coastal leasehold verified and sealed.'
                    }
                ]
            },
            {
                titleNumber: 'LR-032/NKR/00001',
                countyCode: '032',
                registrySequence: 1,
                locationWard: 'Lake View',
                county: 'Nakuru',
                landUse: 'Agricultural',
                tenureType: 'Freehold',
                deedPlanNumber: 'DP-032-2026-00001',
                ownerIdNumber: 'KE-ID-31849201',
                encumbrances: 'NIL — No registered encumbrances',
                certificateNumber: 'LG-032-2026-00001',
                issuedByRegistrar: false,
                isListedForSale: true,
                coordinates: { lat: -0.745, lng: 36.449 },
                sizeAcres: 2.0,
                listingPrice: 9200000,
                additionalNotes: 'Fertile Naivasha agricultural holding in Lake View ward with piped irrigation & survey beacons.',
                status: 'Verified',
                verifiedBy: registrar._id,
                verifiedAt: new Date('2026-05-08T11:30:00Z'),
                issuedAt: new Date('2026-05-08T11:30:00Z'),
                reviewedAt: new Date('2026-05-08T11:30:00Z'),
                logs: [
                    {
                        eventType: 'Verified',
                        transferDate: new Date('2026-05-08'),
                        previousOwner: seller.name,
                        newOwner: seller.name,
                        verifiedBy: `Chief Registrar ${registrar.name}`,
                        notes: 'Nakuru Land Registry freehold title verified.'
                    }
                ]
            },
            {
                titleNumber: 'LR-042/KSM/00001',
                countyCode: '042',
                registrySequence: 1,
                locationWard: 'Market Milimani',
                county: 'Kisumu',
                landUse: 'Residential',
                tenureType: 'Freehold',
                deedPlanNumber: 'DP-042-2026-00001',
                ownerIdNumber: 'KE-ID-31849201',
                encumbrances: 'NIL — No registered encumbrances',
                certificateNumber: 'LG-042-2026-00001',
                issuedByRegistrar: false,
                isListedForSale: true,
                coordinates: { lat: -0.11, lng: 34.756 },
                sizeAcres: 0.5,
                listingPrice: 7500000,
                additionalNotes: 'Prime lakeside residential parcel in Market Milimani, Kisumu Central with electricity and murram road frontage.',
                status: 'Verified',
                verifiedBy: registrar._id,
                verifiedAt: new Date('2026-05-12T10:00:00Z'),
                issuedAt: new Date('2026-05-12T10:00:00Z'),
                reviewedAt: new Date('2026-05-12T10:00:00Z'),
                logs: [
                    {
                        eventType: 'Verified',
                        transferDate: new Date('2026-05-12'),
                        previousOwner: seller.name,
                        newOwner: seller.name,
                        verifiedBy: `Chief Registrar ${registrar.name}`,
                        notes: 'Kisumu Land Registry parcel verified and sealed.'
                    }
                ]
            },
            {
                titleNumber: 'LR-043/HMB/00001',
                countyCode: '043',
                registrySequence: 1,
                locationWard: 'Homa Bay Central',
                county: 'Homa Bay',
                landUse: 'Residential',
                tenureType: 'Freehold',
                deedPlanNumber: 'DP-043-2026-00001',
                ownerIdNumber: 'KE-ID-31849201',
                encumbrances: 'NIL — No registered encumbrances',
                certificateNumber: 'LG-043-2026-00001',
                issuedByRegistrar: false,
                isListedForSale: true,
                coordinates: { lat: -0.591, lng: 34.485 },
                sizeAcres: 0.5,
                listingPrice: 2800000,
                additionalNotes: 'Clean half-acre residential parcel in Homa Bay Central with gentle lake-breeze elevation and surveyed boundaries.',
                status: 'Verified',
                verifiedBy: registrar._id,
                verifiedAt: new Date('2026-05-14T15:40:00Z'),
                issuedAt: new Date('2026-05-14T15:40:00Z'),
                reviewedAt: new Date('2026-05-14T15:40:00Z'),
                logs: [
                    {
                        eventType: 'Verified',
                        transferDate: new Date('2026-05-14'),
                        previousOwner: seller.name,
                        newOwner: seller.name,
                        verifiedBy: `Chief Registrar ${registrar.name}`,
                        notes: 'Homa Bay County Registry parcel verified and sealed.'
                    }
                ]
            }
        ];

        for (const item of sampleProperties) {
            const cleanWard = normalizeWardName(item.locationWard, item.county);
            const deedFingerprint = computeFingerprint(`${item.titleNumber}|${item.deedPlanNumber}|${seller.name}`);
            const deedSvg = buildOfficialDeedSvg({
                titleNumber: item.titleNumber,
                certificateNumber: item.certificateNumber || 'PENDING-SEAL',
                county: item.county,
                locationWard: cleanWard,
                tenureType: item.tenureType,
                leaseTermYears: item.leaseTermYears,
                landUse: item.landUse,
                sizeAcres: item.sizeAcres,
                listingPrice: item.listingPrice,
                deedPlanNumber: item.deedPlanNumber,
                ownerName: seller.name,
                ownerIdNumber: item.ownerIdNumber,
                encumbrances: item.encumbrances,
                registrarName: registrar.name,
                issuedAt: item.issuedAt || new Date(),
                deedFingerprint,
                coordinates: item.coordinates
            });

            const resolvedSeedImage = resolveDefaultPropertyImage({
                ...item,
                locationWard: cleanWard
            });
            const existing = await Property.findOne({ titleNumber: item.titleNumber });
            if (existing) {
                const existingImgs = Array.isArray(existing.propertyImages) ? existing.propertyImages : [];
                const hasCustomUpload = Boolean(
                    (existing.coverImage && existing.coverImage.startsWith('data:image/')) ||
                    existingImgs.some((src) => typeof src === 'string' && src.startsWith('data:image/'))
                );
                await Property.updateOne(
                    { _id: existing._id },
                    {
                        $set: {
                            locationWard: cleanWard,
                            county: item.county,
                            countyCode: item.countyCode,
                            registrySequence: item.registrySequence,
                            tenureType: item.tenureType,
                            leaseTermYears: item.leaseTermYears || null,
                            deedPlanNumber: item.deedPlanNumber,
                            registeredOwnerName: existing.registeredOwnerName || seller.name,
                            ownerIdNumber: item.ownerIdNumber,
                            encumbrances: item.encumbrances,
                            coordinates: item.coordinates,
                            coverImage: hasCustomUpload ? (existing.coverImage || resolvedSeedImage) : resolvedSeedImage,
                            propertyImages: hasCustomUpload ? existingImgs : [resolvedSeedImage],
                            certificateNumber: existing.certificateNumber || item.certificateNumber || '',
                            deedFingerprint: existing.deedFingerprint || deedFingerprint,
                            issuedAt: existing.issuedAt || item.issuedAt,
                            issuedByRegistrar: existing.issuedByRegistrar || Boolean(item.issuedByRegistrar),
                            deedDocument: existing.deedDocument || deedSvg,
                            deedFileName: existing.deedFileName || `${item.titleNumber.replace(/\//g, '-')}-deed.svg`,
                            deedMimeType: existing.deedMimeType || 'image/svg+xml'
                        }
                    }
                );
                console.log(`Updated registry fields for existing property: ${item.titleNumber}`);
                continue;
            }

            const created = await Property.create({
                titleNumber: item.titleNumber,
                countyCode: item.countyCode,
                registrySequence: item.registrySequence,
                locationWard: cleanWard,
                county: item.county,
                landUse: item.landUse,
                tenureType: item.tenureType,
                leaseTermYears: item.leaseTermYears || null,
                deedPlanNumber: item.deedPlanNumber,
                registeredOwnerName: seller.name,
                ownerIdNumber: item.ownerIdNumber,
                encumbrances: item.encumbrances,
                coordinates: item.coordinates,
                coverImage: resolvedSeedImage,
                propertyImages: [resolvedSeedImage],
                certificateNumber: item.certificateNumber || '',
                deedFingerprint,
                issuedByRegistrar: Boolean(item.issuedByRegistrar),
                isListedForSale: item.isListedForSale !== undefined ? Boolean(item.isListedForSale) : true,
                issuedAt: item.issuedAt,
                sizeAcres: item.sizeAcres,
                listingPrice: item.listingPrice,
                additionalNotes: item.additionalNotes,
                currentOwnerID: seller._id,
                status: item.status,
                deedDocument: deedSvg,
                deedFileName: `${item.titleNumber.replace(/\//g, '-')}-deed.svg`,
                deedMimeType: 'image/svg+xml',
                verifiedBy: item.verifiedBy,
                verifiedAt: item.verifiedAt,
                reviewedAt: item.reviewedAt,
                rejectionCategory: '',
                rejectionReason: ''
            });

            for (const log of item.logs) {
                await HistoryLog.create({
                    propertyId: created._id,
                    ...log
                });
            }
            console.log(`Seeded property: ${item.titleNumber} — ${cleanWard}, ${item.county} (${item.status})`);
        }

        // Normalize any remaining records if run without --reset
        const remainingProps = await Property.find({})
            .select('_id titleNumber locationWard county landUse coverImage propertyImages coordinates')
            .lean();
        let normalizedCount = 0;
        for (const doc of remainingProps) {
            const resolvedGeo = resolveKenyaCoordinates(doc.locationWard, doc.county);
            const nextCounty = doc.county || resolvedGeo.county || 'Nairobi';
            const nextWard = normalizeWardName(doc.locationWard, nextCounty);
            const imgs = Array.isArray(doc.propertyImages) ? doc.propertyImages : [];
            const hasUnsplash = Boolean(doc.coverImage && doc.coverImage.includes('images.unsplash.com'));
            const hasCustom = Boolean(
                (doc.coverImage && doc.coverImage.startsWith('data:image/')) ||
                imgs.some((src) => typeof src === 'string' && src.startsWith('data:image/'))
            );
            const nextImg = resolveDefaultPropertyImage({
                titleNumber: doc.titleNumber,
                locationWard: nextWard,
                county: nextCounty,
                landUse: doc.landUse || 'Residential'
            });

            const patch = {};
            if (nextWard && nextWard !== doc.locationWard) patch.locationWard = nextWard;
            if (!doc.county) patch.county = nextCounty;
            if (!doc.coordinates || doc.coordinates.lat == null) {
                patch.coordinates = { lat: resolvedGeo.lat, lng: resolvedGeo.lng };
            }
            if (!hasCustom && !hasUnsplash) {
                patch.coverImage = nextImg;
                patch.propertyImages = [nextImg];
            }

            if (Object.keys(patch).length > 0) {
                await Property.updateOne({ _id: doc._id }, { $set: patch });
                normalizedCount += 1;
            }
        }
        console.log(`Normalized metadata & images across ${normalizedCount} properties.`);

        console.log('\nSeed complete!');
        console.log(`Registrar: ${registrar.email} / ${adminPassword}`);
        console.log(`Seller:    ${seller.email} / Seller@2026`);
        console.log(`Buyer:     ${buyer.email} / Buyer@2026`);
        process.exit(0);
    } catch (error) {
        console.error('ERROR SEEDING DATABASE:', error);
        process.exit(1);
    }
};

seedDatabase();
