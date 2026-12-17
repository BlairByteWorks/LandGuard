import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    BookOpen,
    ChevronDown,
    HelpCircle,
    MessageSquare,
    Search,
    X,
} from 'lucide-react';
import Layout from '../components/Layout';

const CATEGORIES = [
    'All',
    'General',
    'Buyers',
    'Sellers',
    'Official Deeds & Maps',
    'Security',
];

const FAQ_ITEMS = [
    {
        category: 'General',
        question: 'How does LandGuard verify property authenticity in Kenya?',
        answer:
            'Every property submitted by a seller undergoes dual validation: our AI valuation engine benchmarks the asking price against ward-level market norms, and a certified Chief Registrar audits the uploaded title deed scan and land particulars before issuing a sealed digital Certificate of Title.',
    },
    {
        category: 'Buyers',
        question: 'What can I see inside the Buyer Dashboard?',
        answer:
            'Once signed in as a Buyer, your dashboard gives you full access to all active seller listings nationwide. You can filter by Registrar status (Verified, Pending, or Rejected), search by title number or ward, inspect parcel photos and GPS pins on the Kenya map, and open full Trust Reports.',
    },
    {
        category: 'Buyers',
        question: 'Is the AI Fair-Market Valuation legally binding?',
        answer:
            'No. LandGuard AI Valuation provides an algorithmic benchmark based on county, ward, land use, and acreage comparables to alert buyers to severe overpricing or potential anomalies. Official legal value is determined by certified valuers and stamped transfer instruments.',
    },
    {
        category: 'Official Deeds & Maps',
        question: 'How do Official Sealed Title Deeds and A4 PDF printing work?',
        answer:
            'When a Chief Registrar approves or issues a title, LandGuard generates a structured Certificate of Title (Land Registration Act format) complete with certificate number, property schedule, proprietorship, encumbrances, SHA-256 verification digest, and the Chief Registrar seal. Clicking Print / Save PDF opens an isolated single-page A4 print layout containing only the deed.',
    },
    {
        category: 'Official Deeds & Maps',
        question: 'How does the interactive Kenya Property Map pinpoint parcels?',
        answer:
            'Sellers supply ward-level coordinates or GPS latitude and longitude when listing a parcel. LandGuard plots color-coded markers (Green for Verified, Amber for Pending, Red for Rejected) directly on the interactive Kenya map so buyers can verify physical proximity and county context.',
    },
    {
        category: 'Sellers',
        question: 'How do I list a property and upload my Title Deed cleanly?',
        answer:
            'Sign in to your Seller Portal and submit your Title / Parcel Number, County, Ward, acreage, tenure, asking price, parcel photographs, optional GPS coordinates, and a clear PDF or image copy of your Title Deed. Your submission enters the Chief Registrar review queue immediately.',
    },
    {
        category: 'Sellers',
        question: 'What happens if the Registrar rejects my submission?',
        answer:
            'Registrars cannot reject a submission without specifying a clear ground and written explanation. Inside your Seller Portal, any rejected property displays the exact rejection ground and Registrar notes so you can correct the documentation or particulars and resubmit cleanly.',
    },
    {
        category: 'Security',
        question: 'Who can view my uploaded Title Deed scan?',
        answer:
            'Uploaded raw deed documents are access-controlled and restricted to the listing Seller and authorized Chief Registrars performing official verification. Public listings and the Buyer Dashboard display verification status, AI trust metrics, and Registrar-issued Certificates of Title rather than exposing raw private uploads.',
    },
];

function HelpCenterPage() {
    const [searchQuery, setSearchQuery] = useState('');
    const [activeCategory, setActiveCategory] = useState('All');
    const [openQuestion, setOpenQuestion] = useState(FAQ_ITEMS[0].question);

    const categoryCounts = useMemo(() => {
        const counts = { All: FAQ_ITEMS.length };
        for (const cat of CATEGORIES.slice(1)) {
            counts[cat] = FAQ_ITEMS.filter((item) => item.category === cat).length;
        }
        return counts;
    }, []);

    const filteredFaqs = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return FAQ_ITEMS.filter((item) => {
            const matchesCategory = activeCategory === 'All' || item.category === activeCategory;
            const matchesQuery =
                !q ||
                item.question.toLowerCase().includes(q) ||
                item.answer.toLowerCase().includes(q) ||
                item.category.toLowerCase().includes(q);
            return matchesCategory && matchesQuery;
        });
    }, [searchQuery, activeCategory]);

    const handleToggle = (question) => {
        setOpenQuestion((prev) => (prev === question ? '' : question));
    };

    return (
        <Layout overlayHeader>
            <div className="bg-[#f8f7f5] text-[#002147]">
                {/* Homepage-matched Airy Image-Backed Hero Header + Search */}
                <section
                    data-nav-theme="alabaster"
                    className="relative overflow-hidden border-b border-[#e7e3da] px-4 pt-28 pb-14 sm:px-6 lg:px-8"
                >
                    <div className="absolute inset-0 z-0 bg-[#f8f7f5]">
                        <div className="absolute top-0 right-0 h-[440px] w-[440px] rounded-full bg-[#f0a800]/12 blur-[100px]" />
                        <div className="absolute bottom-0 left-0 h-[360px] w-[360px] rounded-full bg-[#002147]/6 blur-[90px]" />
                        <div
                            className="absolute inset-0 bg-cover bg-center opacity-20"
                            style={{ backgroundImage: "url('/support/help-hero.jpg')" }}
                        />
                    </div>

                    <div className="relative z-10 mx-auto max-w-6xl text-center">
                        <span className="inline-flex items-center gap-2 rounded-full border border-[#e7e3da] bg-white/90 px-4 py-1.5 text-xs font-black tracking-widest text-[#002147] uppercase shadow-sm">
                            <BookOpen className="h-3.5 w-3.5 text-[#f0a800]" />
                            Registry Knowledge Base
                        </span>
                        <h1 className="mt-4 text-3xl font-black tracking-tight text-[#002147] sm:text-4xl lg:text-5xl">
                            LandGuard <span className="text-[#d69500]">Help Center</span>
                        </h1>
                        <p className="mx-auto mt-3 max-w-2xl text-sm font-medium text-[#6e6248] sm:text-base">
                            Guidance on Buyer Dashboard searches, Seller deed uploads, Kenya parcel mapping, and Official Sealed Title Certificates.
                        </p>

                        <div className="mx-auto mt-7 max-w-xl">
                            <div className="relative flex items-center">
                                <Search className="pointer-events-none absolute left-4 h-4 w-4 text-slate-400" />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Search topics (e.g., A4 print, rejection reason, Kenya map)..."
                                    aria-label="Search Help Center articles"
                                    className="w-full rounded-xl border border-[#e7e3da] bg-white/95 py-3 pr-10 pl-11 text-sm text-[#002147] placeholder-slate-400 shadow-md focus:border-[#002147] focus:ring-2 focus:ring-[#002147]/15 focus:outline-none"
                                />
                                {searchQuery && (
                                    <button
                                        type="button"
                                        onClick={() => setSearchQuery('')}
                                        aria-label="Clear search"
                                        className="absolute right-3 rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-[#002147]"
                                    >
                                        <X className="h-4 w-4" />
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </section>

                {/* 2-Column Knowledge Base */}
                <section data-nav-theme="alabaster" className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                        {/* Sticky Left Sidebar */}
                        <aside className="lg:col-span-4">
                            <div className="sticky top-24 space-y-6">
                                <div className="rounded-2xl border border-[#e7e3da] bg-white p-5 shadow-sm">
                                    <h2 className="text-xs font-bold tracking-wider text-[#8d7f5e] uppercase">
                                        Browse by Topic
                                    </h2>
                                    <div className="mt-3 space-y-1.5">
                                        {CATEGORIES.map((category) => {
                                            const isActive = activeCategory === category;
                                            return (
                                                <button
                                                    key={category}
                                                    type="button"
                                                    onClick={() => setActiveCategory(category)}
                                                    className={`flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-left text-sm font-semibold transition-colors ${
                                                        isActive
                                                            ? 'bg-[#002147] text-white'
                                                            : 'text-[#002147] hover:bg-[#f8f7f5]'
                                                    }`}
                                                >
                                                    <span>{category}</span>
                                                    <span
                                                        className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                                                            isActive
                                                                ? 'bg-[#f0a800] text-[#002147]'
                                                                : 'bg-[#f8f7f5] text-[#6e6248]'
                                                        }`}
                                                    >
                                                        {categoryCounts[category]}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                <div className="rounded-2xl border border-[#002147] bg-[#002147] p-6 text-white shadow-sm">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#f0a800] text-[#002147]">
                                        <MessageSquare className="h-5 w-5" />
                                    </div>
                                    <h3 className="mt-4 text-base font-bold text-white">
                                        Need Personal Assistance?
                                    </h3>
                                    <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
                                        Have a specific question about a parcel certificate, title transfer, or account role?
                                    </p>
                                    <Link
                                        to="/contact"
                                        className="mt-5 inline-flex w-full items-center justify-center rounded-lg bg-[#f0a800] px-4 py-2.5 text-sm font-bold text-[#002147] transition-colors hover:bg-[#d69500]"
                                    >
                                        Contact Registry Support
                                    </Link>
                                </div>
                            </div>
                        </aside>

                        {/* FAQ Accordion List */}
                        <div className="lg:col-span-8">
                            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                                <h2 className="text-lg font-bold text-[#002147]">
                                    {activeCategory === 'All' ? 'All Knowledge Base Articles' : activeCategory}
                                </h2>
                                <span className="text-xs font-semibold text-[#6e6248]">
                                    Showing {filteredFaqs.length} {filteredFaqs.length === 1 ? 'article' : 'articles'}
                                </span>
                            </div>

                            {filteredFaqs.length === 0 ? (
                                <div className="rounded-2xl border border-[#e7e3da] bg-white p-10 text-center shadow-sm">
                                    <HelpCircle className="mx-auto h-10 w-10 text-[#8d7f5e]" />
                                    <h3 className="mt-3 text-base font-bold text-[#002147]">
                                        No matching articles found
                                    </h3>
                                    <p className="mt-1 text-sm text-[#6e6248]">
                                        Try clearing your search filter or switching to All categories.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSearchQuery('');
                                            setActiveCategory('All');
                                        }}
                                        className="mt-4 inline-flex items-center rounded-lg bg-[#002147] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#003366]"
                                    >
                                        Reset Filters
                                    </button>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {filteredFaqs.map((faq) => {
                                        const isOpen = openQuestion === faq.question;
                                        return (
                                            <div
                                                key={faq.question}
                                                className={`rounded-2xl border bg-white transition-colors ${
                                                    isOpen ? 'border-[#002147] shadow-sm' : 'border-[#e7e3da]'
                                                }`}
                                            >
                                                <button
                                                    type="button"
                                                    onClick={() => handleToggle(faq.question)}
                                                    aria-expanded={isOpen}
                                                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left sm:px-6"
                                                >
                                                    <div className="flex flex-wrap items-center gap-2.5">
                                                        <span className="rounded-md bg-[#f8f7f5] px-2.5 py-1 text-[11px] font-bold tracking-wider text-[#8d7f5e] uppercase ring-1 ring-[#e7e3da]">
                                                            {faq.category}
                                                        </span>
                                                        <span className="text-sm font-bold text-[#002147] sm:text-base">
                                                            {faq.question}
                                                        </span>
                                                    </div>
                                                    <ChevronDown
                                                        className={`h-5 w-5 shrink-0 text-[#8d7f5e] transition-transform duration-200 ${
                                                            isOpen ? 'rotate-180 text-[#002147]' : ''
                                                        }`}
                                                    />
                                                </button>

                                                {isOpen && (
                                                    <div className="border-t border-[#e7e3da] px-5 py-4 text-sm leading-relaxed text-[#6e6248] sm:px-6">
                                                        {faq.answer}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                </section>
            </div>
        </Layout>
    );
}

export default HelpCenterPage;
