import React from 'react';
import {
    AlertTriangle,
    CheckCircle2,
    FileSearch,
    Lock,
    MapPin,
    ShieldCheck,
} from 'lucide-react';
import { LandGuardSymbol } from './BrandLogo';
import { formatCoords } from '../utils/kenyaLocations';

function VerificationMatrixBadge({ seed = 'LANDGUARD' }) {
    const clean = String(seed || 'LANDGUARD');
    const cells = [];
    for (let r = 0; r < 5; r += 1) {
        for (let c = 0; c < 5; c += 1) {
            const code = clean.charCodeAt((r * 5 + c) % clean.length);
            const isCorner = (r < 2 && c < 2) || (r < 2 && c > 2) || (r > 2 && c < 2);
            if (isCorner || code % 2 === 0) {
                cells.push(
                    <rect
                        key={`${r}-${c}`}
                        x={2 + c * 5}
                        y={2 + r * 5}
                        width="4"
                        height="4"
                        rx="0.5"
                        fill="#0f172a"
                    />
                );
            }
        }
    }
    return (
        <svg
            viewBox="0 0 28 28"
            width="40"
            height="40"
            className="shrink-0 rounded border border-slate-300 bg-white p-0.5"
            aria-hidden="true"
        >
            {cells}
        </svg>
    );
}

export default function OfficialSearchCertificate({ data }) {
    const {
        titleNumber = 'LR-00000/NBO',
        certificateNumber = '',
        searchReference = '',
        searchIssuedAt = null,
        requestedBy = 'Verified Buyer',
        county = 'Nairobi',
        locationWard = 'Kilimani',
        tenureType = 'Freehold',
        leaseTermYears = '',
        landUse = 'Residential',
        sizeAcres = 0,
        listingPrice = 0,
        deedPlanNumber = '',
        ownerName = 'Registered Proprietor',
        ownerIdNumber = 'Registry Verified (Protected)',
        encumbrances = 'NIL — No registered encumbrances',
        registrarName = 'Chief Land Registrar',
        issuedAt = new Date(),
        deedFingerprint = '',
        coordinates = null,
    } = data || {};

    const numericAcres = Number(sizeAcres) || 0;
    const hectares = numericAcres > 0 ? (numericAcres * 0.404686).toFixed(4) : '0.0000';
    const searchDateObj = searchIssuedAt ? new Date(searchIssuedAt) : new Date();
    const shortSearchDate = searchDateObj.toLocaleDateString('en-KE', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    });
    const longSearchDate = searchDateObj.toLocaleDateString('en-KE', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });
    const registeredShortDate = issuedAt
        ? new Date(issuedAt).toLocaleDateString('en-KE', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
        })
        : shortSearchDate;

    const tenureLabel =
        tenureType === 'Leasehold' && leaseTermYears
            ? `Leasehold (${leaseTermYears} Years)`
            : tenureType || 'Freehold';
    const coordsText =
        coordinates?.lat != null && coordinates?.lng != null
            ? formatCoords(coordinates.lat, coordinates.lng)
            : 'Ward Centroid';
    const hasEncumbrance =
        encumbrances && !String(encumbrances).toUpperCase().startsWith('NIL');
    const searchSerial = searchReference || 'LG-SRCH-VERIFIED';
    const registerSerial = certificateNumber || 'LG-CERT-ACTIVE';
    const fullHash = deedFingerprint || 'SHA256-REGISTRY-DIGEST';

    return (
        <article className="relative mx-auto flex max-w-4xl flex-col justify-between overflow-hidden border border-slate-300 bg-white text-[#0f172a] shadow-xl print:h-full print:w-full print:max-w-none print:border-slate-400 print:shadow-none">
            {/* Subtle Non-Transferable Extract Watermark */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
                <span className="-rotate-24 select-none whitespace-nowrap font-sans text-3xl font-black tracking-[0.22em] text-slate-900/[0.035] uppercase sm:text-4xl">
                    OFFICIAL SEARCH EXTRACT
                </span>
            </div>

            {/* Top Non-Transferable Classification Strip */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-900 px-5 py-2 text-[10px] font-bold tracking-[0.16em] text-amber-300 uppercase">
                <span className="inline-flex items-center gap-1.5">
                    <FileSearch size={12} />
                    Form LRA 85 • Official Registry Search Extract
                </span>
                <span className="text-slate-300">For Due Diligence Only (Not a Title Deed)</span>
            </div>

            <div className="relative z-10 flex flex-1 flex-col justify-between p-5 sm:p-7 print:p-6">
                <div className="space-y-4 print:space-y-3">
                    {/* Two-Column Official Registry Letterhead */}
                    <header className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-start print:pb-3">
                        <div className="flex items-start gap-3.5">
                            <LandGuardSymbol size={40} variant="default" className="mt-0.5" />
                            <div>
                                <p className="text-[10px] font-bold tracking-[0.18em] text-slate-500 uppercase">
                                    Republic of Kenya • Ministry of Lands Digital Interface
                                </p>
                                <h1 className="mt-1 text-xl font-black tracking-tight text-[#002147] sm:text-2xl">
                                    CERTIFICATE OF OFFICIAL SEARCH
                                </h1>
                                <p className="mt-0.5 text-[11px] font-medium text-slate-600">
                                    Issued pursuant to Section 34 &amp; Regulation 11 of the Land Registration Act (No. 3 of 2012)
                                </p>
                            </div>
                        </div>

                        <div className="shrink-0 overflow-hidden rounded-lg border border-slate-300 bg-slate-50 font-mono text-[11px]">
                            <div className="grid grid-cols-[auto_1fr] divide-y divide-slate-200">
                                <span className="border-r border-slate-200 bg-slate-100 px-2.5 py-1 font-bold text-slate-600 uppercase">
                                    Search Ref
                                </span>
                                <span className="px-2.5 py-1 font-black text-[#002147]">{searchSerial}</span>

                                <span className="border-r border-slate-200 bg-slate-100 px-2.5 py-1 font-bold text-slate-600 uppercase">
                                    Search Date
                                </span>
                                <span className="px-2.5 py-1 font-semibold text-slate-800">{shortSearchDate}</span>

                                <span className="border-r border-slate-200 bg-slate-100 px-2.5 py-1 font-bold text-slate-600 uppercase">
                                    Register Ref
                                </span>
                                <span className="px-2.5 py-1 font-semibold text-slate-800">{registerSerial}</span>

                                <span className="border-r border-slate-200 bg-slate-100 px-2.5 py-1 font-bold text-slate-600 uppercase">
                                    Applicant
                                </span>
                                <span className="max-w-[160px] truncate px-2.5 py-1 font-sans font-semibold text-slate-800">
                                    {requestedBy || 'Verified Buyer'}
                                </span>
                            </div>
                        </div>
                    </header>

                    {/* Live Verification Status Banner */}
                    <div
                        className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-4 py-2.5 ${
                            hasEncumbrance
                                ? 'border-amber-300 bg-amber-50 text-amber-950'
                                : 'border-emerald-300 bg-emerald-50 text-emerald-950'
                        }`}
                    >
                        <div className="flex items-center gap-2">
                            {hasEncumbrance ? (
                                <AlertTriangle size={17} className="shrink-0 text-amber-600" />
                            ) : (
                                <CheckCircle2 size={17} className="shrink-0 text-emerald-700" />
                            )}
                            <div>
                                <p className="text-xs font-black tracking-wide uppercase">
                                    {hasEncumbrance
                                        ? 'Active Register Record — Encumbrances Noted'
                                        : 'Register Verified & Active — Clean Search Result'}
                                </p>
                            </div>
                        </div>
                        <div className="font-mono text-xs font-bold">
                            {titleNumber} • {county || 'Nairobi'} Land Registry
                        </div>
                    </div>

                    {/* Section 1 — Parcel Identification & Survey Particulars */}
                    <section>
                        <h2 className="mb-1.5 text-[11px] font-black tracking-[0.14em] text-[#002147] uppercase">
                            Section 1 — Parcel Identification &amp; Survey Particulars
                        </h2>
                        <div className="overflow-hidden rounded-lg border border-slate-300 text-xs">
                            <div className="grid grid-cols-1 divide-y divide-slate-200 sm:grid-cols-2 sm:divide-x">
                                <div className="flex items-center justify-between bg-slate-50/70 px-3.5 py-2">
                                    <span className="font-semibold text-slate-500">Title / Parcel Number</span>
                                    <span className="font-mono font-black text-[#002147]">{titleNumber || '—'}</span>
                                </div>
                                <div className="flex items-center justify-between bg-slate-50/70 px-3.5 py-2">
                                    <span className="font-semibold text-slate-500">County / Ward Section</span>
                                    <span className="font-bold text-slate-900">
                                        {locationWard || '—'}, {county || 'Nairobi'}
                                    </span>
                                </div>

                                <div className="flex items-center justify-between bg-white px-3.5 py-2">
                                    <span className="font-semibold text-slate-500">Tenure &amp; Term</span>
                                    <span className="font-bold text-slate-900">{tenureLabel}</span>
                                </div>
                                <div className="flex items-center justify-between bg-white px-3.5 py-2">
                                    <span className="font-semibold text-slate-500">Land Use Classification</span>
                                    <span className="font-bold text-slate-900">{landUse || 'Residential'}</span>
                                </div>

                                <div className="flex items-center justify-between bg-slate-50/70 px-3.5 py-2">
                                    <span className="font-semibold text-slate-500">Approximate Area</span>
                                    <span className="font-bold text-slate-900">
                                        {numericAcres ? `${numericAcres} Acres (${hectares} Ha)` : '—'}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between bg-slate-50/70 px-3.5 py-2">
                                    <span className="font-semibold text-slate-500">Deed Plan / Folio Ref</span>
                                    <span className="font-mono font-bold text-slate-900">{deedPlanNumber || 'N/A'}</span>
                                </div>

                                <div className="flex items-center justify-between bg-white px-3.5 py-2">
                                    <span className="inline-flex items-center gap-1 font-semibold text-slate-500">
                                        <MapPin size={12} className="text-[#002147]" />
                                        Official GPS Pin
                                    </span>
                                    <span className="font-mono font-bold text-slate-900">{coordsText}</span>
                                </div>
                                <div className="flex items-center justify-between bg-white px-3.5 py-2">
                                    <span className="font-semibold text-slate-500">Listed / Assessed Value</span>
                                    <span className="font-black text-[#002147]">
                                        {Number(listingPrice) > 0
                                            ? `Ksh ${Number(listingPrice).toLocaleString()}`
                                            : '—'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Section 2 — Registered Proprietorship Summary */}
                    <section>
                        <h2 className="mb-1.5 text-[11px] font-black tracking-[0.14em] text-[#002147] uppercase">
                            Section 2 — Registered Proprietorship Summary
                        </h2>
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-300 bg-slate-50/60 px-4 py-3 text-xs">
                            <div className="space-y-0.5">
                                <p className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">
                                    Registered Proprietor on File
                                </p>
                                <p className="text-sm font-black text-[#002147]">{ownerName || '—'}</p>
                                <p className="text-[11px] text-slate-500">
                                    Registered on {registeredShortDate}
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-3">
                                <div className="rounded-md border border-slate-200 bg-white px-3 py-1.5">
                                    <p className="flex items-center gap-1 text-[9px] font-bold tracking-wider text-slate-500 uppercase">
                                        <Lock size={10} className="text-slate-400" />
                                        ID / Registry Ref (PII Protected)
                                    </p>
                                    <p className="mt-0.5 font-mono text-xs font-bold text-slate-800">
                                        {ownerIdNumber || 'Registry Verified (Protected)'}
                                    </p>
                                </div>

                                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-100 px-3 py-1 text-[11px] font-bold text-emerald-800">
                                    <ShieldCheck size={13} />
                                    Verified Proprietor
                                </span>
                            </div>
                        </div>
                    </section>

                    {/* Section 3 — Encumbrances, Cautions & Restrictions */}
                    <section>
                        <h2 className="mb-1.5 text-[11px] font-black tracking-[0.14em] text-[#002147] uppercase">
                            Section 3 — Encumbrances, Cautions &amp; Restrictions
                        </h2>
                        <div
                            className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-xs ${
                                hasEncumbrance
                                    ? 'border-amber-300 bg-amber-50/70 text-amber-950'
                                    : 'border-emerald-200 bg-emerald-50/60 text-emerald-900'
                            }`}
                        >
                            <span className="font-bold">
                                {encumbrances || 'NIL — No registered encumbrances, charges, or cautions'}
                            </span>
                            <span className="shrink-0 font-mono text-[10px] font-black uppercase">
                                {hasEncumbrance ? 'Caution Noted' : 'Clean Record'}
                            </span>
                        </div>
                    </section>
                </div>

                {/* Bottom Certification, Rectangular Ink Stamp & Digital Checksum */}
                <div className="mt-auto pt-4 print:pt-3">
                    <div className="flex flex-col items-start justify-between gap-4 border-t border-slate-300 pt-4 sm:flex-row sm:items-end print:pt-3">
                        <div className="max-w-md space-y-2">
                            <p className="text-xs leading-relaxed text-slate-600">
                                I certify that the foregoing particulars are a true extract from the LandGuard Digital Land Register as at{' '}
                                <span className="font-bold text-[#002147]">{longSearchDate}</span>.
                            </p>
                            <div className="pt-1">
                                <p className="text-xs font-black text-[#002147]">
                                    {registrarName || 'Chief Land Registrar'}
                                </p>
                                <p className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">
                                    Chief Land Registrar • Official Search Officer
                                </p>
                            </div>
                        </div>

                        {/* Distinct Rectangular Registry Ink Stamp (visually distinct from Title Deed circular seal) */}
                        <div
                            className="-rotate-3 self-center rounded border-2 border-dashed border-[#002147] bg-slate-50/90 px-4 py-2.5 text-center shadow-sm sm:self-end"
                            title="Official Registry Search Ink Stamp"
                        >
                            <div className="border border-emerald-700/70 px-3 py-1.5">
                                <p className="text-[9px] font-black tracking-[0.18em] text-[#002147] uppercase">
                                    LandGuard Kenya Registry
                                </p>
                                <p className="mt-0.5 text-xs font-black tracking-wider text-emerald-700 uppercase">
                                    Official Search Verified
                                </p>
                                <p className="mt-0.5 font-mono text-[9px] font-bold text-slate-600">
                                    VALID AS OF {shortSearchDate.toUpperCase()}
                                </p>
                                <p className="mt-0.5 text-[8px] font-black tracking-widest text-amber-700 uppercase">
                                    Not a Transferable Title
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Digital Checksum + Legal Disclaimer Footer */}
                    <div className="mt-3.5 flex flex-col items-start justify-between gap-2.5 border-t border-slate-200 pt-2.5 sm:flex-row sm:items-center">
                        <div className="flex items-center gap-2.5">
                            <VerificationMatrixBadge seed={fullHash} />
                            <div>
                                <p className="text-[9px] font-black tracking-[0.14em] text-[#002147] uppercase">
                                    Registry Verification Digest (SHA-256)
                                </p>
                                <p className="mt-0.5 break-all font-mono text-[9px] text-slate-500">
                                    {fullHash}
                                </p>
                            </div>
                        </div>
                        <p className="max-w-xs text-[9px] font-bold text-slate-500 sm:text-right">
                            Original Certificate of Title is held exclusively by the Registered Proprietor and Chief Land Registrar.
                        </p>
                    </div>
                </div>
            </div>
        </article>
    );
}
