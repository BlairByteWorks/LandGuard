import React, { useId } from 'react';
import { CheckCircle, ShieldCheck } from 'lucide-react';
import { LandGuardSymbol } from './BrandLogo';
import { formatCoords, getCountyByName } from '../utils/kenyaLocations';

const SERIF_DISPLAY = { fontFamily: '"Playfair Display", Georgia, serif' };
const SERIF_BODY = { fontFamily: '"EB Garamond", Georgia, serif' };

function buildRosettePath(cx, cy, outerR, innerR, points = 32) {
    const step = (Math.PI * 2) / (points * 2);
    let d = '';
    for (let i = 0; i < points * 2; i += 1) {
        const r = i % 2 === 0 ? outerR : innerR;
        const angle = i * step - Math.PI / 2;
        const x = (cx + Math.cos(angle) * r).toFixed(2);
        const y = (cy + Math.sin(angle) * r).toFixed(2);
        d += `${i === 0 ? 'M' : 'L'}${x},${y} `;
    }
    return `${d}Z`;
}

const ROSETTE_D = buildRosettePath(75, 75, 72, 68.5, 36);

export function OfficialSealStamp({ size = 142, isDraft = false, className = '' }) {
    const rawId = useId();
    const topArcId = `seal-top-${rawId.replace(/:/g, '')}`;
    const bottomArcId = `seal-bot-${rawId.replace(/:/g, '')}`;

    return (
        <div
            style={{ width: size, height: size }}
            className={`relative inline-flex items-center justify-center select-none ${isDraft ? 'opacity-75' : ''} ${className}`}
            title={isDraft ? 'Draft Seal Preview' : 'Official Chief Land Registrar Seal'}
        >
            <svg viewBox="0 0 150 150" width={size} height={size} className="overflow-visible">
                <defs>
                    {/* Upper semicircle: left-to-right clockwise across top */}
                    <path id={topArcId} d="M 21,75 A 54,54 0 1,1 129,75" />
                    {/* Lower semicircle: left-to-right counter-clockwise across bottom (upright text!) */}
                    <path id={bottomArcId} d="M 15,75 A 60,60 0 0,0 135,75" />
                </defs>

                {/* Serrated Sovereign Gold Outer Foil Rim */}
                <path d={ROSETTE_D} fill="#F0A800" fillOpacity="0.16" stroke="#D69500" strokeWidth="1.5" />
                {/* Deep Navy Primary Ring */}
                <circle cx="75" cy="75" r="65.5" fill="#FCF9F2" stroke="#002147" strokeWidth="2.8" />
                {/* Gold Milled Inner Ring */}
                <circle cx="75" cy="75" r="61.5" fill="none" stroke="#F0A800" strokeWidth="1.3" strokeDasharray="2.5 2" />
                {/* Inner Medallion Border */}
                <circle cx="75" cy="75" r="42" fill="#FFFFFF" stroke="#002147" strokeWidth="1.5" />
                <circle cx="75" cy="75" r="39" fill="none" stroke="#F0A800" strokeOpacity="0.55" strokeWidth="1" />

                {/* Divider Stars at 9 o'clock and 3 o'clock */}
                <circle cx="20.5" cy="75" r="2.2" fill="#D69500" />
                <circle cx="129.5" cy="75" r="2.2" fill="#D69500" />

                <text fontSize="6.7" fontWeight="800" letterSpacing="1.35" fill="#002147" fontFamily="'Public Sans', sans-serif">
                    <textPath href={`#${topArcId}`} startOffset="50%" textAnchor="middle">
                        CHIEF LAND REGISTRAR • KENYA
                    </textPath>
                </text>

                <text fontSize="6.7" fontWeight="800" letterSpacing="1.45" fill="#B47800" fontFamily="'Public Sans', sans-serif">
                    <textPath href={`#${bottomArcId}`} startOffset="50%" textAnchor="middle">
                        {isDraft ? 'DRAFT PREVIEW SEAL' : 'OFFICIAL DIGITAL SEAL'}
                    </textPath>
                </text>
            </svg>

            <div className="absolute inset-0 flex items-center justify-center">
                <LandGuardSymbol size={Math.round(size * 0.36)} variant="default" />
            </div>
        </div>
    );
}

function VerificationMatrixBadge({ seed = 'LANDGUARD' }) {
    const clean = String(seed || 'LANDGUARD');
    const cells = [];
    for (let r = 0; r < 5; r += 1) {
        for (let c = 0; c < 5; c += 1) {
            const code = clean.charCodeAt((r * 5 + c) % clean.length);
            const isCorner = (r < 2 && c < 2) || (r < 2 && c > 2) || (r > 2 && c < 2);
            if (isCorner || code % 2 === 0) {
                cells.push(<rect key={`${r}-${c}`} x={2 + c * 5} y={2 + r * 5} width="4" height="4" rx="0.6" fill="#002147" />);
            }
        }
    }
    return (
        <svg viewBox="0 0 28 28" width="44" height="44" className="border border-[#E7E3DA] bg-white rounded p-0.5 shrink-0" aria-hidden="true">
            {cells}
        </svg>
    );
}

export default function OfficialTitleDeed({ data, isPreview = false }) {
    const {
        titleNumber = 'LR-00000/NBO',
        certificateNumber = '',
        county = 'Nairobi',
        countyCode = '',
        registrySequence = null,
        locationWard = 'Kilimani',
        tenureType = 'Freehold',
        leaseTermYears = '',
        landUse = 'Residential',
        sizeAcres = 0,
        listingPrice = 0,
        deedPlanNumber = '',
        ownerName = 'Registered Proprietor',
        ownerIdNumber = '',
        encumbrances = 'NIL — No registered encumbrances',
        registrarName = 'Chief Land Registrar',
        issuedAt = new Date(),
        deedFingerprint = '',
        coordinates = null
    } = data || {};

    const numericAcres = Number(sizeAcres) || 0;
    const resolvedCountyCode = countyCode || getCountyByName(county)?.code || '';
    const formattedSequence = registrySequence ? `Entry #${String(registrySequence).padStart(5, '0')}` : '';
    const hectares = numericAcres > 0 ? (numericAcres * 0.404686).toFixed(4) : '0.0000';
    const formattedDate = issuedAt
        ? new Date(issuedAt).toLocaleDateString('en-KE', { year: 'numeric', month: 'long', day: 'numeric' })
        : new Date().toLocaleDateString('en-KE', { year: 'numeric', month: 'long', day: 'numeric' });
    const shortDate = issuedAt
        ? new Date(issuedAt).toLocaleDateString('en-KE', { year: 'numeric', month: 'short', day: 'numeric' })
        : new Date().toLocaleDateString('en-KE', { year: 'numeric', month: 'short', day: 'numeric' });
    const tenureLabel = tenureType === 'Leasehold' && leaseTermYears
        ? `Leasehold (${leaseTermYears} Years)`
        : tenureType || 'Freehold';
    const fullHash = deedFingerprint || 'SHA256-MINTED-UPON-REGISTRAR-SEALING';
    const serialLabel = certificateNumber || (isPreview ? 'DRAFT-PREVIEW' : 'LG-CERT-PENDING');
    const coordsText = coordinates?.lat != null && coordinates?.lng != null
        ? formatCoords(coordinates.lat, coordinates.lng)
        : 'Ward Centroid';
    const hasEncumbrance = encumbrances && !String(encumbrances).toUpperCase().startsWith('NIL');

    return (
        <article className="lg-deed-article relative bg-[#FCF9F2] border-[6px] border-[#002147] p-1.5 sm:p-2.5 rounded-sm shadow-2xl text-[#181610] max-w-4xl mx-auto flex flex-col print:max-w-none print:w-full print:h-full print:shadow-none print:rounded-none">
            {/* Inner Gold Guilloche Border */}
            <div className="border-2 border-[#D69500] p-1 flex-1 flex flex-col">
                <div className="border border-[#002147]/30 px-5 py-6 sm:px-10 sm:py-8 print:px-8 print:py-6 relative overflow-hidden flex-1 flex flex-col justify-between">
                    {/* Subtle Centered Watermark */}
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.045]">
                        <LandGuardSymbol size={340} variant="mono" />
                    </div>

                    {/* Classical Corner Ornaments */}
                    <div className="pointer-events-none absolute top-2.5 left-2.5 w-5 h-5 border-t-2 border-l-2 border-[#002147]" />
                    <div className="pointer-events-none absolute top-2.5 right-2.5 w-5 h-5 border-t-2 border-r-2 border-[#002147]" />
                    <div className="pointer-events-none absolute bottom-2.5 left-2.5 w-5 h-5 border-b-2 border-l-2 border-[#002147]" />
                    <div className="pointer-events-none absolute bottom-2.5 right-2.5 w-5 h-5 border-b-2 border-r-2 border-[#002147]" />

                    <div className="relative z-10">
                        {/* Top Micro-Metadata Strip */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 print:pb-3 border-b border-[#E2D9C5] text-[10px] font-bold uppercase tracking-[0.16em] text-[#6E6248]">
                        <span>
                            {formattedSequence ? `${formattedSequence} • ` : 'Edition 1 • '}
                            Registered: {shortDate}
                        </span>
                        <div className="flex items-center gap-2">
                            <span className="font-mono bg-[#002147] text-[#F0A800] px-2.5 py-0.5 rounded text-[11px] font-bold tracking-wider">
                                {serialLabel}
                            </span>
                            <span className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-black ${
                                isPreview ? 'bg-amber-100 text-amber-900' : 'bg-green-100 text-green-900'
                            }`}>
                                {isPreview ? <ShieldCheck size={11} /> : <CheckCircle size={11} />}
                                {isPreview ? 'Preview' : 'Verified'}
                            </span>
                        </div>
                    </div>

                    {/* Centered Sovereign Legal Header */}
                    <header className="relative z-10 text-center py-6 border-b-2 border-[#002147]">
                        <div className="flex justify-center mb-3">
                            <LandGuardSymbol size={52} variant="default" />
                        </div>
                        <p style={SERIF_DISPLAY} className="text-xs sm:text-sm font-bold uppercase tracking-[0.32em] text-[#002147]">
                            Republic of Kenya
                        </p>
                        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#8D7F5E] mt-1">
                            The Land Registration Act (No. 3 of 2012)
                        </p>
                        <h1 style={SERIF_DISPLAY} className="text-3xl sm:text-4xl font-extrabold text-[#002147] tracking-wide mt-2">
                            CERTIFICATE OF TITLE
                        </h1>

                        <div className="flex items-center justify-center gap-3 my-3">
                            <span className="h-[1px] w-16 bg-[#D69500]" />
                            <span className="h-2 w-2 rotate-45 bg-[#002147]" />
                            <span className="h-[1px] w-16 bg-[#D69500]" />
                        </div>

                        <p style={SERIF_BODY} className="max-w-2xl mx-auto text-sm sm:text-base italic text-[#3F3A2E] leading-relaxed">
                            This is to certify that the undermentioned proprietor is registered as the proprietor of the parcel of land described herein, subject to the entries set out in this Register and the provisions of the Land Registration Act.
                        </p>
                    </header>

                    {/* PART A — PROPERTY SECTION */}
                    <section className="relative z-10 mt-6">
                        <div className="bg-[#002147] text-white px-4 py-2 flex items-center justify-between">
                            <h2 className="text-[11px] font-black uppercase tracking-[0.18em]">
                                Part A — Property Section (Description of Land)
                            </h2>
                            <span className="text-[10px] font-mono text-[#F0A800]">
                                {county || 'Nairobi'} Land Registry{resolvedCountyCode ? ` • Code ${resolvedCountyCode}` : ''}
                            </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 border-x border-b border-[#002147]/25 bg-white/80 text-sm">
                            <div className="p-3 border-b sm:border-r border-[#E2D9C5]">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-[#8D7F5E]">Title / Parcel Number</p>
                                <p className="font-black text-[#002147] mt-0.5 text-base">{titleNumber || '—'}</p>
                            </div>
                            <div className="p-3 border-b sm:border-r border-[#E2D9C5]">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-[#8D7F5E]">County Registry</p>
                                <p className="font-bold text-[#002147] mt-0.5">{county || 'Nairobi'}</p>
                            </div>
                            <div className="p-3 border-b border-[#E2D9C5]">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-[#8D7F5E]">Registration Section / Ward</p>
                                <p className="font-bold text-[#002147] mt-0.5">{locationWard || '—'}</p>
                            </div>

                            <div className="p-3 border-b sm:border-r border-[#E2D9C5]">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-[#8D7F5E]">Tenure</p>
                                <p className="font-bold text-[#002147] mt-0.5">{tenureLabel}</p>
                            </div>
                            <div className="p-3 border-b sm:border-r border-[#E2D9C5]">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-[#8D7F5E]">Land Use Classification</p>
                                <p className="font-bold text-[#002147] mt-0.5">{landUse || 'Residential'}</p>
                            </div>
                            <div className="p-3 border-b border-[#E2D9C5]">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-[#8D7F5E]">Deed Plan / Folio Ref</p>
                                <p className="font-bold text-[#002147] mt-0.5 font-mono text-xs pt-0.5">{deedPlanNumber || 'N/A'}</p>
                            </div>

                            <div className="p-3 border-b sm:border-b-0 sm:border-r border-[#E2D9C5]">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-[#8D7F5E]">Approximate Area</p>
                                <p className="font-bold text-[#002147] mt-0.5">
                                    {numericAcres ? `${numericAcres} Acres (${hectares} Ha)` : '—'}
                                </p>
                            </div>
                            <div className="p-3 border-b sm:border-b-0 sm:border-r border-[#E2D9C5]">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-[#8D7F5E]">Assessed / Listed Value</p>
                                <p className="font-black text-[#002147] mt-0.5">
                                    {Number(listingPrice) > 0 ? `Ksh ${Number(listingPrice).toLocaleString()}` : '—'}
                                </p>
                            </div>
                            <div className="p-3">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-[#8D7F5E]">Official Survey GPS Pin</p>
                                <p className="font-mono text-xs font-bold text-[#002147] mt-0.5">{coordsText}</p>
                            </div>
                        </div>
                    </section>

                    {/* PART B — PROPRIETORSHIP SECTION */}
                    <section className="relative z-10 mt-5">
                        <div className="bg-[#002147] text-white px-4 py-2">
                            <h2 className="text-[11px] font-black uppercase tracking-[0.18em]">
                                Part B — Proprietorship Section
                            </h2>
                        </div>
                        <div className="overflow-x-auto border-x border-b border-[#002147]/25 bg-white/80">
                            <table className="w-full text-left border-collapse text-xs sm:text-sm">
                                <thead>
                                    <tr className="bg-[#F4EFE4] border-b border-[#E2D9C5] text-[10px] font-black uppercase tracking-wider text-[#6E6248]">
                                        <th className="px-3.5 py-2 border-r border-[#E2D9C5] w-14">Entry</th>
                                        <th className="px-3.5 py-2 border-r border-[#E2D9C5]">Date</th>
                                        <th className="px-3.5 py-2 border-r border-[#E2D9C5]">Registered Proprietor</th>
                                        <th className="px-3.5 py-2 border-r border-[#E2D9C5]">ID / Registry Ref</th>
                                        <th className="px-3.5 py-2 text-right">Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr className="text-[#002147]">
                                        <td className="px-3.5 py-3 border-r border-[#E2D9C5] font-mono font-bold">01</td>
                                        <td className="px-3.5 py-3 border-r border-[#E2D9C5] whitespace-nowrap">{shortDate}</td>
                                        <td className="px-3.5 py-3 border-r border-[#E2D9C5] font-black">{ownerName || '—'}</td>
                                        <td className="px-3.5 py-3 border-r border-[#E2D9C5] font-mono text-xs font-bold">{ownerIdNumber || 'Registry Verified'}</td>
                                        <td className="px-3.5 py-3 text-right font-bold text-green-700">Active Proprietor</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </section>

                    {/* PART C — ENCUMBRANCES SECTION */}
                    <section className="relative z-10 mt-5 print:mt-4 break-inside-avoid">
                        <div className="bg-[#002147] text-white px-4 py-2">
                            <h2 className="text-[11px] font-black uppercase tracking-[0.18em]">
                                Part C — Encumbrances &amp; Special Conditions
                            </h2>
                        </div>
                        <div className="overflow-x-auto border-x border-b border-[#002147]/25 bg-white/80">
                            <table className="w-full text-left border-collapse text-xs sm:text-sm">
                                <thead>
                                    <tr className="bg-[#F4EFE4] border-b border-[#E2D9C5] text-[10px] font-black uppercase tracking-wider text-[#6E6248]">
                                        <th className="px-3.5 py-2 border-r border-[#E2D9C5] w-14">Entry</th>
                                        <th className="px-3.5 py-2 border-r border-[#E2D9C5]">Particulars of Encumbrances / Cautions</th>
                                        <th className="px-3.5 py-2 text-right">Registry Verification</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr>
                                        <td className="px-3.5 py-3 border-r border-[#E2D9C5] font-mono font-bold text-[#002147]">01</td>
                                        <td className={`px-3.5 py-3 border-r border-[#E2D9C5] font-bold ${hasEncumbrance ? 'text-amber-800' : 'text-green-800'}`}>
                                            {encumbrances || 'NIL — No registered encumbrances'}
                                        </td>
                                        <td className="px-3.5 py-3 text-right text-xs font-bold text-[#002147]">
                                            {hasEncumbrance ? 'Noted on Register' : 'Clean Title'}
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </section>
                    </div>

                    {/* Attestation, Signature, Official Seal & Hash Strip (Anchored to bottom of A4 sheet) */}
                    <div className="relative z-10 mt-auto pt-6 print:pt-4 break-inside-avoid">
                        <footer className="pt-5 border-t-2 border-[#002147]/20 flex flex-col sm:flex-row items-start sm:items-end justify-between gap-6">
                        <div className="space-y-3 flex-1">
                            <p style={SERIF_BODY} className="text-sm sm:text-base italic text-[#3F3A2E]">
                                GIVEN under my hand and the Official Seal of the Chief Land Registrar on <span className="font-semibold not-italic text-[#002147]">{formattedDate}</span>.
                            </p>

                            <div className="pt-1 max-w-xs">
                                {/* Formal Calligraphic Registrar Signature SVG */}
                                <svg viewBox="0 0 220 44" className="h-9 w-44 text-[#002147]" fill="none" aria-hidden="true">
                                    <path
                                        d="M8 32 C22 10, 32 10, 28 29 C26 37, 44 16, 56 22 C63 26, 66 31, 78 24 C90 17, 94 10, 99 26 C103 36, 118 20, 134 25 C148 29, 166 19, 208 23"
                                        stroke="currentColor"
                                        strokeWidth="2.1"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    />
                                </svg>
                                <div className="border-t border-[#002147]/50 pt-1.5">
                                    <p className="text-sm font-black text-[#002147]">{registrarName || 'Chief Land Registrar'}</p>
                                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#8D7F5E]">
                                        Chief Land Registrar • LandGuard Registry
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="self-center sm:self-end shrink-0">
                            <OfficialSealStamp size={142} isDraft={isPreview} />
                        </div>
                    </footer>

                    {/* Digital Integrity Footer Strip */}
                    <div className="mt-6 print:mt-4 pt-3 border-t border-[#E2D9C5] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <VerificationMatrixBadge seed={fullHash} />
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[#002147]">
                                    Digital Registry Authenticity Hash (SHA-256)
                                </p>
                                <p className="font-mono text-[10px] text-[#6E6248] break-all mt-0.5">
                                    {fullHash}
                                </p>
                            </div>
                        </div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#8D7F5E] shrink-0">
                            Verified via LandGuard KE
                        </span>
                    </div>
                    </div>
                </div>
            </div>
        </article>
    );
}
