import React from 'react';
import { Link } from 'react-router-dom';
import {
    AlertTriangle,
    ArrowRight,
    Award,
    Building2,
    CheckCircle2,
    FileCheck2,
    Lock,
    MapPin,
    Scale,
    ShieldCheck,
    Users,
} from 'lucide-react';
import Layout from '../components/Layout';
import { useAuth } from '../context/useAuth';

const PILLARS = [
    {
        icon: Award,
        title: 'Official Sealed Title Deeds',
        description:
            'Every verified parcel receives a serialized digital Certificate of Title carrying the Chief Registrar seal and SHA-256 verification digest.',
    },
    {
        icon: Scale,
        title: 'AI Fair-Market Valuation',
        description:
            'Independent acreage and ward benchmarks flag overpricing or anomalies before buyers commit capital to a transaction.',
    },
    {
        icon: Lock,
        title: 'Immutable Chain of Custody',
        description:
            'Role-isolated workflows track every upload, registrar review, rejection reason, and issued title in an auditable record.',
    },
];

const CRISIS_POINTS = [
    'Forged or duplicated paper title deeds circulating outside official county registries.',
    'Opaque parcel boundaries and unverified seller claims across rapidly growing Kenyan wards.',
    'Speculative pricing detached from fair per-acre market rates in neighboring blocks.',
    'Months of manual registry queues before buyers know if an encumbrance exists.',
];

const STANDARD_POINTS = [
    'Direct document verification and structured official deed issuance by a Chief Registrar.',
    'Interactive Kenya parcel mapping pinpointing county, ward, and GPS boundary coordinates.',
    'Transparent rejection logs stating exact compliance grounds so sellers can remediate cleanly.',
    'Instant single-page A4 official certificate printing and public trust status lookup.',
];

const STAKEHOLDERS = [
    {
        badge: 'FOR BUYERS',
        icon: MapPin,
        title: 'Buyer Dashboard',
        description:
            'Browse all active seller listings across Kenya, inspect parcel photos and map pins, filter by Registrar verification status, and print official A4 title certificates.',
        points: ['Live Kenya map & ward search', 'Trust reports & AI valuations', 'Verified seal & encumbrance check'],
    },
    {
        badge: 'FOR SELLERS',
        icon: Building2,
        title: 'Seller Portal',
        description:
            'Publish clean property listings with parcel imagery, exact GPS coordinates, and authenticated deed scans while tracking registrar inspection feedback in real time.',
        points: ['Structured deed & parcel submission', 'Real-time pending & verified badges', 'Clear rejection reasons for resubmission'],
    },
    {
        badge: 'FOR REGISTRARS',
        icon: FileCheck2,
        title: 'Chief Registrar Console',
        description:
            'Audit submitted title deeds side-by-side, reject deficient records with mandatory stated grounds, or seal and issue standardized digital Certificates of Title.',
        points: ['Clean deed issuance retaining legal form', 'Official Chief Registrar digital seal', 'Mandatory reason enforcement on rejection'],
    },
];

function getDashboardRoute(role) {
    if (role === 'Buyer') return { path: '/buyer', label: 'Open Buyer Dashboard' };
    if (role === 'Seller') return { path: '/seller', label: 'Open Seller Portal' };
    if (role === 'Registrar') return { path: '/registrar', label: 'Open Registrar Console' };
    return { path: '/login', label: 'Access Registry Portal' };
}

function AboutPage() {
    const { isAuthenticated, user } = useAuth();
    const ctaTarget = isAuthenticated ? getDashboardRoute(user?.role) : { path: '/login', label: 'Get Started with LandGuard' };

    return (
        <Layout overlayHeader>
            <div className="bg-[#f8f7f5] text-[#002147]">
                {/* Homepage-matched Airy Image-Backed Hero Header */}
                <section
                    data-nav-theme="alabaster"
                    className="relative overflow-hidden border-b border-[#e7e3da] px-4 pt-28 pb-16 sm:px-6 lg:px-8"
                >
                    <div className="absolute inset-0 z-0 bg-[#f8f7f5]">
                        <div className="absolute top-0 right-0 h-[440px] w-[440px] rounded-full bg-[#f0a800]/12 blur-[100px]" />
                        <div className="absolute bottom-0 left-0 h-[360px] w-[360px] rounded-full bg-[#002147]/6 blur-[90px]" />
                        <div
                            className="absolute inset-0 bg-cover bg-center opacity-20"
                            style={{ backgroundImage: "url('/support/about-hero.jpg')" }}
                        />
                    </div>

                    <div className="relative z-10 mx-auto max-w-6xl">
                        <div className="max-w-3xl">
                            <span className="inline-flex items-center gap-2 rounded-full border border-[#e7e3da] bg-white/90 px-4 py-1.5 text-xs font-black tracking-widest text-[#002147] uppercase shadow-sm">
                                <ShieldCheck className="h-3.5 w-3.5 text-[#f0a800]" />
                                About LandGuard Kenya
                            </span>
                            <h1 className="mt-5 text-3xl font-black tracking-tight text-[#002147] sm:text-4xl lg:text-5xl">
                                Securing Kenya&apos;s land market through{' '}
                                <span className="text-[#d69500]">verified digital title records.</span>
                            </h1>
                            <p className="mt-4 text-base leading-relaxed font-medium text-[#6e6248] sm:text-lg">
                                LandGuard connects property buyers, verified sellers, and Chief Land Registrars on a single transparent platform combining official deed authentication, interactive Kenya parcel mapping, and AI valuation intelligence.
                            </p>
                        </div>
                    </div>
                </section>

                {/* 3-Column Institutional Pillar Bar */}
                <section data-nav-theme="white" className="border-b border-[#e7e3da] bg-white">
                    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
                        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                            {PILLARS.map((pillar) => {
                                const Icon = pillar.icon;
                                return (
                                    <div key={pillar.title} className="flex items-start gap-4 rounded-xl border border-[#e7e3da] bg-[#f8f7f5] p-5">
                                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#002147] text-[#f0a800]">
                                            <Icon className="h-5 w-5" />
                                        </div>
                                        <div>
                                            <h2 className="text-sm font-bold text-[#002147]">{pillar.title}</h2>
                                            <p className="mt-1 text-sm leading-relaxed text-[#6e6248]">{pillar.description}</p>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>

                {/* Crisis vs Standard 2-Column Comparison */}
                <section data-nav-theme="alabaster" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
                        <div className="rounded-2xl border border-[#e7e3da] bg-white p-7 shadow-sm sm:p-8">
                            <div className="inline-flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-bold tracking-wider text-amber-800 uppercase">
                                <AlertTriangle className="h-4 w-4 text-amber-600" />
                                The Crisis We Address
                            </div>
                            <h2 className="mt-4 text-2xl font-bold text-[#002147]">
                                Fragmented verification leaves buyers exposed to costly disputes.
                            </h2>
                            <p className="mt-2.5 text-sm leading-relaxed text-[#6e6248]">
                                Paper-heavy conveyancing slows down legitimate transactions while leaving room for double allocations, tampered scans, and unverified valuations.
                            </p>
                            <ul className="mt-6 space-y-3.5">
                                {CRISIS_POINTS.map((point) => (
                                    <li key={point} className="flex items-start gap-3 text-sm text-slate-700">
                                        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-amber-500" />
                                        <span>{point}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div className="rounded-2xl border border-[#e7e3da] bg-white p-7 shadow-sm sm:p-8">
                            <div className="inline-flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-bold tracking-wider text-emerald-800 uppercase">
                                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                                The LandGuard Standard
                            </div>
                            <h2 className="mt-4 text-2xl font-bold text-[#002147]">
                                Registry-grade validation built directly into every workspace.
                            </h2>
                            <p className="mt-2.5 text-sm leading-relaxed text-[#6e6248]">
                                Every parcel passes structured legal review and geospatial indexing so buyers can confirm title authenticity before scheduling a site visit.
                            </p>
                            <ul className="mt-6 space-y-3.5">
                                {STANDARD_POINTS.map((point) => (
                                    <li key={point} className="flex items-start gap-3 text-sm text-slate-700">
                                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                                        <span>{point}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </section>

                {/* Stakeholder Dashboards Overview */}
                <section data-nav-theme="white" className="border-t border-[#e7e3da] bg-white">
                    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
                        <div className="max-w-2xl">
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-[#8d7f5e] uppercase">
                                <Users className="h-3.5 w-3.5 text-[#f0a800]" />
                                Dedicated Role Workspaces
                            </span>
                            <h2 className="mt-2 text-2xl font-extrabold text-[#002147] sm:text-3xl">
                                Built for Every Stakeholder
                            </h2>
                            <p className="mt-2 text-sm leading-relaxed text-[#6e6248] sm:text-base">
                                Separation of duties guarantees that buyers inspect, sellers disclose, and registrars certify without overlapping privileges.
                            </p>
                        </div>

                        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
                            {STAKEHOLDERS.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <div key={item.title} className="flex flex-col rounded-2xl border border-[#e7e3da] bg-[#f8f7f5] p-6">
                                        <div className="flex items-center justify-between">
                                            <span className="text-[11px] font-bold tracking-wider text-[#8d7f5e] uppercase">
                                                {item.badge}
                                            </span>
                                            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[#002147] ring-1 ring-[#e7e3da]">
                                                <Icon className="h-4 w-4" />
                                            </div>
                                        </div>
                                        <h3 className="mt-4 text-lg font-bold text-[#002147]">{item.title}</h3>
                                        <p className="mt-2 flex-1 text-sm leading-relaxed text-[#6e6248]">{item.description}</p>
                                        <div className="mt-5 space-y-2 border-t border-[#e7e3da] pt-4">
                                            {item.points.map((pt) => (
                                                <div key={pt} className="flex items-center gap-2 text-xs font-semibold text-[#002147]">
                                                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#f0a800]" />
                                                    <span>{pt}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>

                {/* Role-Aware CTA Banner */}
                <section data-nav-theme="alabaster" className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
                    <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-[#002147] bg-[#002147] p-8 text-white sm:flex-row sm:items-center">
                        <div>
                            <h2 className="text-xl font-bold text-white sm:text-2xl">
                                Ready to verify or register a Kenyan land parcel?
                            </h2>
                            <p className="mt-1.5 text-sm text-slate-200">
                                Enter your dedicated workspace or speak directly with our Kenya National Registry Desk covering all 47 counties.
                            </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                            <Link
                                to={ctaTarget.path}
                                className="inline-flex items-center gap-2 rounded-lg bg-[#f0a800] px-5 py-2.5 text-sm font-bold text-[#002147] transition-colors hover:bg-[#d69500]"
                            >
                                <span>{ctaTarget.label}</span>
                                <ArrowRight className="h-4 w-4" />
                            </Link>
                            <Link
                                to="/contact"
                                className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/20"
                            >
                                Contact Support
                            </Link>
                        </div>
                    </div>
                </section>
            </div>
        </Layout>
    );
}

export default AboutPage;
