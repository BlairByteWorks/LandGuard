const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');

dotenv.config();

const User = require('./models/User');
const Property = require('./models/Property');
const HistoryLog = require('./models/HistoryLog');
const { computeFingerprint, buildOfficialDeedSvg } = require('./utils/deedCertificate');

const upsertUser = async ({ name, email, password, role }) => {
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    return User.findOneAndUpdate(
        { email: email.toLowerCase() },
        { name, email: email.toLowerCase(), password: hashedPassword, role },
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

        const adminPassword = process.env.SEED_ADMIN_PASSWORD || '@AdminReg001';
        const registrar = await upsertUser({
            name: 'Chief Registrar',
            email: 'admin@landguard.com',
            password: adminPassword,
            role: 'Registrar'
        });

        const seller = await upsertUser({
            name: 'Wanjiku Mwangi',
            email: 'seller@landguard.com',
            password: 'Seller@2026',
            role: 'Seller'
        });

        const buyer = await upsertUser({
            name: 'David Ochieng',
            email: 'buyer@landguard.com',
            password: 'Buyer@2026',
            role: 'Buyer'
        });

        const sampleProperties = [
            {
                titleNumber: 'LR-10421/NBO',
                locationWard: 'Kilimani',
                county: 'Nairobi',
                landUse: 'Residential',
                tenureType: 'Leasehold',
                leaseTermYears: 99,
                deedPlanNumber: 'DP-NBO-10421',
                ownerIdNumber: 'KE-ID-28491022',
                encumbrances: 'NIL — No registered encumbrances',
                certificateNumber: 'LG-CERT-2026-10421A',
                issuedByRegistrar: false,
                coordinates: { lat: -1.2896, lng: 36.7875 },
                coverImage: '/properties/kilimani.jpg',
                propertyImages: ['/properties/kilimani.jpg'],
                sizeAcres: 0.5,
                listingPrice: 22500000,
                additionalNotes: 'Prime serviced parcel off Argwings Kodhek Road with perimeter wall and borehole access.',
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
                        verifiedBy: 'Nairobi Lands Registry',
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
                        verifiedBy: 'Chief Registrar',
                        notes: 'Digital deed matched against Ministry registry.'
                    }
                ]
            },
            {
                titleNumber: 'LR-20884/KRN',
                locationWard: 'Karen',
                county: 'Nairobi',
                landUse: 'Residential',
                tenureType: 'Freehold',
                deedPlanNumber: 'DP-KRN-20884',
                ownerIdNumber: 'KE-ID-28491022',
                encumbrances: 'NIL — No registered encumbrances',
                certificateNumber: 'LG-CERT-2026-20884B',
                issuedByRegistrar: true,
                coordinates: { lat: -1.3192, lng: 36.7069 },
                coverImage: '/properties/karen.jpg',
                propertyImages: ['/properties/karen.jpg'],
                sizeAcres: 1.0,
                listingPrice: 36500000,
                additionalNotes: 'Mature trees, red soil, gated community access near Karen Hardy.',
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
                        verifiedBy: 'Nairobi Lands Registry',
                        notes: 'Freehold subdivision title deed issued.'
                    },
                    {
                        eventType: 'Issued',
                        transferDate: new Date('2026-04-15'),
                        previousOwner: 'Republic of Kenya — Chief Land Registrar',
                        newOwner: seller.name,
                        verifiedBy: 'Chief Registrar',
                        notes: 'Official Title Deed LG-CERT-2026-20884B issued and sealed.'
                    }
                ]
            },
            {
                titleNumber: 'LR-30912/WST',
                locationWard: 'Westlands',
                county: 'Nairobi',
                landUse: 'Commercial',
                tenureType: 'Leasehold',
                leaseTermYears: 99,
                deedPlanNumber: 'DP-WST-30912',
                ownerIdNumber: 'KE-ID-28491022',
                encumbrances: 'NIL — No registered encumbrances',
                certificateNumber: 'LG-CERT-2026-30912C',
                issuedByRegistrar: false,
                coordinates: { lat: -1.2673, lng: 36.8114 },
                coverImage: '/properties/westlands.jpg',
                propertyImages: ['/properties/westlands.jpg'],
                sizeAcres: 0.25,
                listingPrice: 14000000,
                additionalNotes: 'Zoned for high-rise mixed commercial development with dual road frontage.',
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
                        verifiedBy: 'Chief Registrar',
                        notes: 'Commercial zoning & deed validated.'
                    }
                ]
            },
            {
                titleNumber: 'KBU-7741/RIR',
                locationWard: 'Ruiru',
                county: 'Kiambu',
                landUse: 'Mixed-Use',
                tenureType: 'Freehold',
                deedPlanNumber: 'DP-KBU-7741',
                ownerIdNumber: 'KE-ID-28491022',
                encumbrances: 'NIL — No registered encumbrances',
                certificateNumber: 'LG-CERT-2026-7741D',
                issuedByRegistrar: false,
                coordinates: { lat: -1.1489, lng: 36.9606 },
                coverImage: '/properties/ruiru.jpg',
                propertyImages: ['/properties/ruiru.jpg'],
                sizeAcres: 0.5,
                listingPrice: 4900000,
                additionalNotes: 'Corner plot 800m off Thika Superhighway, ready for immediate development.',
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
                        verifiedBy: 'Chief Registrar',
                        notes: 'Kiambu registry records confirmed.'
                    }
                ]
            },
            {
                titleNumber: 'MKS-5519/SYK',
                locationWard: 'Syokimau',
                county: 'Machakos',
                landUse: 'Residential',
                tenureType: 'Freehold',
                deedPlanNumber: 'DP-MKS-5519',
                ownerIdNumber: 'KE-ID-28491022',
                encumbrances: 'NIL — No registered encumbrances',
                coordinates: { lat: -1.3578, lng: 36.9258 },
                coverImage: '/properties/syokimau.jpg',
                propertyImages: ['/properties/syokimau.jpg'],
                sizeAcres: 0.25,
                listingPrice: 3100000,
                additionalNotes: 'Quarter-acre plot near Mombasa Road SGR terminus.',
                status: 'Pending',
                logs: [
                    {
                        eventType: 'Submitted',
                        transferDate: new Date('2026-04-25'),
                        previousOwner: 'Registry Filing',
                        newOwner: seller.name,
                        verifiedBy: 'Pending Registrar Review',
                        notes: 'Awaiting Machakos Lands Registry cross-check.'
                    }
                ]
            },
            {
                titleNumber: 'LR-99031/MSA',
                locationWard: 'Mombasa Rd',
                county: 'Nairobi',
                landUse: 'Commercial',
                tenureType: 'Leasehold',
                leaseTermYears: 99,
                deedPlanNumber: 'DP-MSA-99031',
                ownerIdNumber: 'KE-ID-28491022',
                encumbrances: 'Pending stamp duty clearance',
                coordinates: { lat: -1.3358, lng: 36.8856 },
                coverImage: '/properties/mombasa-rd.jpg',
                propertyImages: ['/properties/mombasa-rd.jpg'],
                sizeAcres: 0.5,
                listingPrice: 32000000,
                additionalNotes: 'Industrial corridor parcel.',
                status: 'Rejected',
                verifiedBy: registrar._id,
                reviewedAt: new Date('2026-04-22T16:10:00Z'),
                rejectionCategory: 'Missing Official Registrar Seal / Stamp',
                rejectionReason: 'Uploaded deed scan is missing the official Registrar seal and stamp duty endorsement.',
                logs: [
                    {
                        eventType: 'Submitted',
                        transferDate: new Date('2026-04-21'),
                        previousOwner: 'Registry Filing',
                        newOwner: seller.name,
                        verifiedBy: 'Seller Portal',
                        notes: 'Initial deed submission.'
                    },
                    {
                        eventType: 'Rejected',
                        transferDate: new Date('2026-04-22'),
                        previousOwner: seller.name,
                        newOwner: seller.name,
                        verifiedBy: 'Chief Registrar',
                        notes: 'Uploaded deed scan is missing the official Registrar seal and stamp duty endorsement.'
                    }
                ]
            }
        ];

        for (const item of sampleProperties) {
            const deedFingerprint = computeFingerprint(`${item.titleNumber}|${item.deedPlanNumber}|${seller.name}`);
            const deedSvg = buildOfficialDeedSvg({
                titleNumber: item.titleNumber,
                certificateNumber: item.certificateNumber || 'PENDING-SEAL',
                county: item.county,
                locationWard: item.locationWard,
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

            const existing = await Property.findOne({ titleNumber: item.titleNumber });
            if (existing) {
                await Property.updateOne(
                    { _id: existing._id },
                    {
                        $set: {
                            tenureType: item.tenureType,
                            leaseTermYears: item.leaseTermYears || null,
                            deedPlanNumber: item.deedPlanNumber,
                            registeredOwnerName: existing.registeredOwnerName || seller.name,
                            ownerIdNumber: item.ownerIdNumber,
                            encumbrances: item.encumbrances,
                            coordinates: existing.coordinates?.lat != null ? existing.coordinates : item.coordinates,
                            coverImage: existing.coverImage || item.coverImage,
                            propertyImages: (existing.propertyImages && existing.propertyImages.length > 0)
                                ? existing.propertyImages
                                : item.propertyImages,
                            certificateNumber: existing.certificateNumber || item.certificateNumber || '',
                            deedFingerprint: existing.deedFingerprint || deedFingerprint,
                            issuedAt: existing.issuedAt || item.issuedAt,
                            issuedByRegistrar: existing.issuedByRegistrar || Boolean(item.issuedByRegistrar),
                            deedDocument: existing.deedDocument || deedSvg,
                            deedFileName: existing.deedFileName || `${item.titleNumber.replace('/', '-')}-deed.svg`,
                            rejectionCategory: existing.rejectionCategory || item.rejectionCategory || '',
                            deedMimeType: existing.deedMimeType || 'image/svg+xml'
                        }
                    }
                );
                console.log(`Updated registry fields for existing property: ${item.titleNumber}`);
                continue;
            }

            const created = await Property.create({
                titleNumber: item.titleNumber,
                locationWard: item.locationWard,
                county: item.county,
                landUse: item.landUse,
                tenureType: item.tenureType,
                leaseTermYears: item.leaseTermYears || null,
                deedPlanNumber: item.deedPlanNumber,
                registeredOwnerName: seller.name,
                ownerIdNumber: item.ownerIdNumber,
                encumbrances: item.encumbrances,
                coordinates: item.coordinates,
                coverImage: item.coverImage,
                propertyImages: item.propertyImages,
                certificateNumber: item.certificateNumber || '',
                deedFingerprint,
                issuedByRegistrar: Boolean(item.issuedByRegistrar),
                issuedAt: item.issuedAt,
                sizeAcres: item.sizeAcres,
                listingPrice: item.listingPrice,
                additionalNotes: item.additionalNotes,
                currentOwnerID: seller._id,
                status: item.status,
                deedDocument: deedSvg,
                deedFileName: `${item.titleNumber.replace('/', '-')}-deed.svg`,
                deedMimeType: 'image/svg+xml',
                verifiedBy: item.verifiedBy,
                verifiedAt: item.verifiedAt,
                reviewedAt: item.reviewedAt,
                rejectionCategory: item.rejectionCategory || '',
                rejectionReason: item.rejectionReason || ''
            });

            for (const log of item.logs) {
                await HistoryLog.create({
                    propertyId: created._id,
                    ...log
                });
            }
            console.log(`Seeded property: ${item.titleNumber} (${item.status})`);
        }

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
