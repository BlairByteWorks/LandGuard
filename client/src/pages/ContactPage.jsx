import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
    CheckCircle2,
    Clock,
    Headphones,
    Loader2,
    Mail,
    MapPin,
    MessageSquare,
    Phone,
    Search,
    Send,
    ShieldCheck,
} from 'lucide-react';
import Layout from '../components/Layout';
import api from '../api/client';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';

const OFFICE_CHANNELS = [
    {
        icon: MapPin,
        label: 'Nairobi Headquarters',
        primary: 'Ardhi Plaza, 4th Floor, Upper Hill',
        secondary: 'P.O. Box 45120-00100, Nairobi, Kenya',
    },
    {
        icon: Phone,
        label: 'Registry Telephone Desk',
        primary: '+254 700 412 890',
        secondary: '+254 20 804 5100 (Landline)',
    },
    {
        icon: Mail,
        label: 'Support & Verification Email',
        primary: 'support@landguard.co.ke',
        secondary: 'registrar@landguard.co.ke',
    },
    {
        icon: Clock,
        label: 'Operating Hours (EAT)',
        primary: 'Mon - Fri: 8:00 AM - 5:00 PM EAT',
        secondary: 'Sat: 9:00 AM - 1:00 PM EAT',
    },
];

function getStatusPillClass(status) {
    if (status === 'Resolved') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (status === 'Reviewed') return 'bg-blue-50 text-blue-700 border-blue-200';
    return 'bg-amber-50 text-amber-800 border-amber-200';
}

function getNormalizedReplies(ticket) {
    if (!ticket) return [];
    if (Array.isArray(ticket.replies) && ticket.replies.length > 0) {
        return ticket.replies;
    }
    if (ticket.registrarReply) {
        return [
            {
                _id: `${ticket.ticketRef}-legacy-reply`,
                senderName: ticket.repliedBy || 'Chief Registrar',
                senderRole: 'Registrar',
                message: ticket.registrarReply,
                createdAt: ticket.repliedAt || ticket.updatedAt,
            },
        ];
    }
    return [];
}

function ContactPage() {
    const { isAuthenticated, user } = useAuth();
    const { showToast } = useToast();

    const [activeCardTab, setActiveCardTab] = useState('send');

    const [formData, setFormData] = useState({
        name: user?.name || '',
        email: user?.email || '',
        subject: 'Title Verification Inquiry',
        titleNumber: '',
        message: '',
    });
    const [submitting, setSubmitting] = useState(false);
    const [ticketRef, setTicketRef] = useState('');
    const [submittedEmail, setSubmittedEmail] = useState('');

    // Ticket Tracker State
    const [trackTicketRef, setTrackTicketRef] = useState('');
    const [trackEmail, setTrackEmail] = useState(user?.email || '');
    const [trackingLoading, setTrackingLoading] = useState(false);
    const [trackError, setTrackError] = useState('');
    const [trackedTicket, setTrackedTicket] = useState(null);

    const dashboardPath =
        user?.role === 'Seller' ? '/seller' : user?.role === 'Buyer' ? '/buyer' : null;

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (formData.name.trim().length < 2) {
            showToast('Please enter your full name (at least 2 characters).', 'warning');
            return;
        }
        if (formData.message.trim().length < 10) {
            showToast('Please provide at least 10 characters in your message.', 'warning');
            return;
        }

        setSubmitting(true);
        try {
            const cleanEmail = formData.email.trim();
            const { data } = await api.post('/contact', {
                name: formData.name.trim(),
                email: cleanEmail,
                subject: formData.subject,
                titleNumber: formData.titleNumber.trim(),
                message: formData.message.trim(),
            });
            setTicketRef(data.ticketRef || 'LG-MSG-VERIFIED');
            setSubmittedEmail(cleanEmail);
            showToast(
                data.message || 'Inquiry routed to the Registrar Support Inbox.',
                'success'
            );
            setFormData((prev) => ({ ...prev, titleNumber: '', message: '' }));
        } catch (err) {
            const errorMsg =
                err?.response?.data?.message ||
                'Unable to submit inquiry right now. Please try again shortly.';
            showToast(errorMsg, 'error');
        } finally {
            setSubmitting(false);
        }
    };

    const performTrackLookup = async (refToFind, emailToFind) => {
        const cleanRef = String(refToFind || '').trim().toUpperCase();
        const cleanEmail = String(emailToFind || '').trim().toLowerCase();
        if (!cleanRef || !cleanEmail) {
            setTrackError('Please enter both your Ticket Reference and Email Address.');
            return;
        }

        setTrackingLoading(true);
        setTrackError('');
        setTrackedTicket(null);
        try {
            const { data } = await api.get('/contact/track', {
                params: { ticketRef: cleanRef, email: cleanEmail },
            });
            setTrackedTicket(data.inquiry);
        } catch (err) {
            setTrackError(
                err?.response?.data?.message ||
                    'No inquiry found matching that Ticket Reference and Email.'
            );
        } finally {
            setTrackingLoading(false);
        }
    };

    const handleTrackSubmit = async (e) => {
        e.preventDefault();
        await performTrackLookup(trackTicketRef, trackEmail);
    };

    const handleTrackJustSubmitted = async () => {
        const lookupEmail = submittedEmail || formData.email;
        setTrackTicketRef(ticketRef);
        setTrackEmail(lookupEmail);
        setActiveCardTab('track');
        await performTrackLookup(ticketRef, lookupEmail);
    };

    const trackedReplies = getNormalizedReplies(trackedTicket);

    return (
        <Layout overlayHeader>
            <div className="bg-[#f8f7f5] text-[#002147]">
                {/* Homepage-matched Airy Image-Backed Hero Header */}
                <section
                    data-nav-theme="alabaster"
                    className="relative overflow-hidden border-b border-[#e7e3da] px-4 pt-28 pb-14 sm:px-6 lg:px-8"
                >
                    <div className="absolute inset-0 z-0 bg-[#f8f7f5]">
                        <div className="absolute top-0 right-0 h-[440px] w-[440px] rounded-full bg-[#f0a800]/12 blur-[100px]" />
                        <div className="absolute bottom-0 left-0 h-[360px] w-[360px] rounded-full bg-[#002147]/6 blur-[90px]" />
                        <div
                            className="absolute inset-0 bg-cover bg-center opacity-20"
                            style={{ backgroundImage: "url('/support/contact-hero.jpg')" }}
                        />
                    </div>

                    <div className="relative z-10 mx-auto max-w-6xl">
                        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                            <div className="max-w-2xl">
                                <span className="inline-flex items-center gap-2 rounded-full border border-[#e7e3da] bg-white/90 px-4 py-1.5 text-xs font-black tracking-widest text-[#002147] uppercase shadow-sm">
                                    <Headphones className="h-3.5 w-3.5 text-[#f0a800]" />
                                    Registry Support Desk
                                </span>
                                <h1 className="mt-4 text-3xl font-black tracking-tight text-[#002147] sm:text-4xl lg:text-5xl">
                                    Contact <span className="text-[#d69500]">LandGuard Kenya</span>
                                </h1>
                                <p className="mt-3 text-sm leading-relaxed font-medium text-[#6e6248] sm:text-base">
                                    Send verification questions directly into the Chief Registrar&apos;s Support Inbox or track replies using your ticket reference.
                                </p>
                            </div>
                            <div className="inline-flex items-center gap-2 rounded-xl border border-[#e7e3da] bg-white/90 px-4 py-2.5 text-xs font-bold text-[#002147] shadow-sm">
                                <Clock className="h-4 w-4 text-[#f0a800]" />
                                <span>Typical response: within 4 business hours</span>
                            </div>
                        </div>
                    </div>
                </section>

                {/* 2-Column Support Desk Content */}
                <section data-nav-theme="alabaster" className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-1 gap-8 lg:grid-cols-5">
                        {/* Left Column: Structured Channels */}
                        <div className="space-y-6 lg:col-span-2">
                            <div className="rounded-2xl border border-[#e7e3da] bg-white p-6 shadow-sm sm:p-7">
                                <h2 className="text-lg font-bold text-[#002147]">
                                    Official Support Channels
                                </h2>
                                <p className="mt-1 text-sm text-[#6e6248]">
                                    Direct lines to our Upper Hill registry coordination desk.
                                </p>

                                <div className="mt-6 space-y-5">
                                    {OFFICE_CHANNELS.map((channel) => {
                                        const Icon = channel.icon;
                                        return (
                                            <div key={channel.label} className="flex items-start gap-3.5">
                                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#f8f7f5] text-[#002147] ring-1 ring-[#e7e3da]">
                                                    <Icon className="h-4 w-4" />
                                                </div>
                                                <div>
                                                    <p className="text-xs font-bold tracking-wider text-[#8d7f5e] uppercase">
                                                        {channel.label}
                                                    </p>
                                                    <p className="mt-0.5 text-sm font-semibold text-[#002147]">
                                                        {channel.primary}
                                                    </p>
                                                    <p className="text-xs text-[#6e6248]">
                                                        {channel.secondary}
                                                    </p>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>

                                <div className="mt-7 rounded-xl border border-[#e7e3da] bg-[#f8f7f5] p-4">
                                    <div className="flex items-start gap-3">
                                        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#002147]" />
                                        <div>
                                            <p className="text-xs font-bold text-[#002147] uppercase">
                                                Direct Registrar Escalation
                                            </p>
                                            <p className="mt-1 text-xs leading-relaxed text-[#6e6248]">
                                                Every submitted message lands straight in the Registrar Support Inbox with a tracked ticket reference and in-app reply thread.
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Right Column: Support Form + Ticket Tracker */}
                        <div className="lg:col-span-3">
                            <div className="rounded-2xl border border-[#e7e3da] bg-white p-6 shadow-sm sm:p-8">
                                {/* 2-Tab Switcher */}
                                <div className="mb-6 flex rounded-xl border border-[#e7e3da] bg-[#f8f7f5] p-1">
                                    <button
                                        type="button"
                                        onClick={() => setActiveCardTab('send')}
                                        className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-bold transition-colors sm:text-sm ${
                                            activeCardTab === 'send'
                                                ? 'bg-[#002147] text-white shadow-sm'
                                                : 'text-[#6e6248] hover:text-[#002147]'
                                        }`}
                                    >
                                        <Send className="h-3.5 w-3.5" />
                                        <span>Send a Support Message</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setActiveCardTab('track')}
                                        className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-bold transition-colors sm:text-sm ${
                                            activeCardTab === 'track'
                                                ? 'bg-[#002147] text-white shadow-sm'
                                                : 'text-[#6e6248] hover:text-[#002147]'
                                        }`}
                                    >
                                        <Search className="h-3.5 w-3.5" />
                                        <span>Track Ticket &amp; Replies</span>
                                    </button>
                                </div>

                                {activeCardTab === 'send' ? (
                                    ticketRef ? (
                                        <div className="py-6 text-center">
                                            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200">
                                                <CheckCircle2 className="h-7 w-7" />
                                            </div>
                                            <h2 className="mt-4 text-2xl font-bold text-[#002147]">
                                                Delivered to Registrar Support Inbox
                                            </h2>
                                            <p className="mx-auto mt-2 max-w-md text-sm text-[#6e6248]">
                                                Your inquiry is now queued inside the Chief Registrar&apos;s Support Inbox. Save your ticket reference to read official replies right here or in your dashboard.
                                            </p>
                                            <div className="mt-5 inline-flex items-center gap-2 rounded-xl border border-[#e7e3da] bg-[#f8f7f5] px-5 py-3">
                                                <span className="text-xs font-bold tracking-wider text-[#8d7f5e] uppercase">
                                                    Ticket Ref:
                                                </span>
                                                <span className="font-mono text-sm font-extrabold text-[#002147]">
                                                    {ticketRef}
                                                </span>
                                            </div>
                                            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                                                <button
                                                    type="button"
                                                    onClick={handleTrackJustSubmitted}
                                                    className="cursor-pointer rounded-lg bg-[#f0a800] px-5 py-2.5 text-sm font-bold text-[#002147] transition-colors hover:bg-[#d69500]"
                                                >
                                                    Track This Ticket
                                                </button>
                                                {isAuthenticated && dashboardPath && (
                                                    <Link
                                                        to={dashboardPath}
                                                        className="rounded-lg bg-[#002147] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#003366]"
                                                    >
                                                        Open My Inquiries
                                                    </Link>
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={() => setTicketRef('')}
                                                    className="cursor-pointer rounded-lg border border-[#e7e3da] bg-white px-5 py-2.5 text-sm font-semibold text-[#002147] transition-colors hover:bg-[#f8f7f5]"
                                                >
                                                    Send Another Inquiry
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        <>
                                            <div>
                                                <h2 className="text-xl font-bold text-[#002147]">
                                                    Send a Support Message
                                                </h2>
                                                <p className="mt-1 text-sm text-[#6e6248]">
                                                    Include your Title / Parcel Number if inquiring about an existing submission.
                                                </p>
                                            </div>

                                            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                                                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                                                    <div>
                                                        <label
                                                            htmlFor="contact-name"
                                                            className="block text-xs font-bold tracking-wider text-[#002147] uppercase"
                                                        >
                                                            Full Name
                                                        </label>
                                                        <input
                                                            id="contact-name"
                                                            name="name"
                                                            type="text"
                                                            required
                                                            value={formData.name}
                                                            onChange={handleChange}
                                                            placeholder="e.g., Wanjiku Mwangi"
                                                            className="mt-1.5 w-full rounded-xl border border-[#e7e3da] bg-[#f8f7f5] px-4 py-2.5 text-sm text-[#002147] placeholder-slate-400 focus:border-[#002147] focus:bg-white focus:ring-2 focus:ring-[#002147]/15 focus:outline-none"
                                                        />
                                                    </div>

                                                    <div>
                                                        <label
                                                            htmlFor="contact-email"
                                                            className="block text-xs font-bold tracking-wider text-[#002147] uppercase"
                                                        >
                                                            Email Address
                                                        </label>
                                                        <input
                                                            id="contact-email"
                                                            name="email"
                                                            type="email"
                                                            required
                                                            value={formData.email}
                                                            onChange={handleChange}
                                                            placeholder="you@example.co.ke"
                                                            className="mt-1.5 w-full rounded-xl border border-[#e7e3da] bg-[#f8f7f5] px-4 py-2.5 text-sm text-[#002147] placeholder-slate-400 focus:border-[#002147] focus:bg-white focus:ring-2 focus:ring-[#002147]/15 focus:outline-none"
                                                        />
                                                    </div>
                                                </div>

                                                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                                                    <div>
                                                        <label
                                                            htmlFor="contact-subject"
                                                            className="block text-xs font-bold tracking-wider text-[#002147] uppercase"
                                                        >
                                                            Inquiry Category
                                                        </label>
                                                        <select
                                                            id="contact-subject"
                                                            name="subject"
                                                            value={formData.subject}
                                                            onChange={handleChange}
                                                            className="mt-1.5 w-full rounded-xl border border-[#e7e3da] bg-[#f8f7f5] px-4 py-2.5 text-sm text-[#002147] focus:border-[#002147] focus:bg-white focus:ring-2 focus:ring-[#002147]/15 focus:outline-none"
                                                        >
                                                            <option value="Title Verification Inquiry">
                                                                Title Verification Inquiry
                                                            </option>
                                                            <option value="Rejected Listing Clarification">
                                                                Rejected Listing Clarification
                                                            </option>
                                                            <option value="Official Certificate & Seal Issue">
                                                                Official Certificate &amp; Seal Issue
                                                            </option>
                                                            <option value="Buyer / Seller Account Access">
                                                                Buyer / Seller Account Access
                                                            </option>
                                                            <option value="Report Suspected Fraudulent Listing">
                                                                Report Suspected Fraudulent Listing
                                                            </option>
                                                        </select>
                                                    </div>

                                                    <div>
                                                        <label
                                                            htmlFor="contact-title-number"
                                                            className="block text-xs font-bold tracking-wider text-[#002147] uppercase"
                                                        >
                                                            Title / Parcel Number (Optional)
                                                        </label>
                                                        <input
                                                            id="contact-title-number"
                                                            name="titleNumber"
                                                            type="text"
                                                            value={formData.titleNumber}
                                                            onChange={handleChange}
                                                            placeholder="e.g., LR-20418/NBO"
                                                            className="mt-1.5 w-full rounded-xl border border-[#e7e3da] bg-[#f8f7f5] px-4 py-2.5 text-sm text-[#002147] uppercase placeholder:normal-case placeholder-slate-400 focus:border-[#002147] focus:bg-white focus:ring-2 focus:ring-[#002147]/15 focus:outline-none"
                                                        />
                                                    </div>
                                                </div>

                                                <div>
                                                    <label
                                                        htmlFor="contact-message"
                                                        className="block text-xs font-bold tracking-wider text-[#002147] uppercase"
                                                    >
                                                        Message Details
                                                    </label>
                                                    <textarea
                                                        id="contact-message"
                                                        name="message"
                                                        rows={5}
                                                        required
                                                        value={formData.message}
                                                        onChange={handleChange}
                                                        placeholder="Describe your question, Title Number (if applicable), and how our team can assist..."
                                                        className="mt-1.5 w-full rounded-xl border border-[#e7e3da] bg-[#f8f7f5] px-4 py-3 text-sm text-[#002147] placeholder-slate-400 focus:border-[#002147] focus:bg-white focus:ring-2 focus:ring-[#002147]/15 focus:outline-none"
                                                    />
                                                </div>

                                                <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                                                    <p className="text-xs text-[#6e6248]">
                                                        Need immediate answers?{' '}
                                                        <Link to="/help" className="font-semibold text-[#002147] underline hover:text-[#f0a800]">
                                                            Search our Help Center
                                                        </Link>
                                                    </p>
                                                    <button
                                                        type="submit"
                                                        disabled={submitting}
                                                        className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#002147] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#003366] disabled:cursor-not-allowed disabled:opacity-60"
                                                    >
                                                        {submitting ? (
                                                            <>
                                                                <Loader2 className="h-4 w-4 animate-spin" />
                                                                <span>Submitting...</span>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <Send className="h-4 w-4 text-[#f0a800]" />
                                                                <span>Submit Inquiry</span>
                                                            </>
                                                        )}
                                                    </button>
                                                </div>
                                            </form>
                                        </>
                                    )
                                ) : (
                                    <div className="space-y-6">
                                        <div>
                                            <h2 className="text-xl font-bold text-[#002147]">
                                                Track Ticket &amp; Official Replies
                                            </h2>
                                            <p className="mt-1 text-sm text-[#6e6248]">
                                                Enter your Ticket Reference and Email Address to inspect status updates and Registrar replies.
                                            </p>
                                        </div>

                                        <form onSubmit={handleTrackSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                            <div>
                                                <label
                                                    htmlFor="track-ticket-ref"
                                                    className="block text-xs font-bold tracking-wider text-[#002147] uppercase"
                                                >
                                                    Ticket Reference
                                                </label>
                                                <input
                                                    id="track-ticket-ref"
                                                    type="text"
                                                    required
                                                    value={trackTicketRef}
                                                    onChange={(e) => setTrackTicketRef(e.target.value)}
                                                    placeholder="e.g., LG-MSG-A1B2"
                                                    className="mt-1.5 w-full rounded-xl border border-[#e7e3da] bg-[#f8f7f5] px-4 py-2.5 font-mono text-sm text-[#002147] uppercase placeholder:font-sans placeholder:normal-case placeholder-slate-400 focus:border-[#002147] focus:bg-white focus:outline-none"
                                                />
                                            </div>

                                            <div>
                                                <label
                                                    htmlFor="track-email"
                                                    className="block text-xs font-bold tracking-wider text-[#002147] uppercase"
                                                >
                                                    Email Address
                                                </label>
                                                <input
                                                    id="track-email"
                                                    type="email"
                                                    required
                                                    value={trackEmail}
                                                    onChange={(e) => setTrackEmail(e.target.value)}
                                                    placeholder="you@example.co.ke"
                                                    className="mt-1.5 w-full rounded-xl border border-[#e7e3da] bg-[#f8f7f5] px-4 py-2.5 text-sm text-[#002147] placeholder-slate-400 focus:border-[#002147] focus:bg-white focus:outline-none"
                                                />
                                            </div>

                                            <div className="sm:col-span-2 flex justify-end">
                                                <button
                                                    type="submit"
                                                    disabled={trackingLoading}
                                                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#002147] px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#003366] disabled:opacity-60"
                                                >
                                                    {trackingLoading ? (
                                                        <Loader2 className="h-4 w-4 animate-spin" />
                                                    ) : (
                                                        <Search className="h-4 w-4 text-[#f0a800]" />
                                                    )}
                                                    Look Up Ticket
                                                </button>
                                            </div>
                                        </form>

                                        {trackError && (
                                            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                                                {trackError}
                                            </div>
                                        )}

                                        {trackedTicket && (
                                            <div className="space-y-4 rounded-2xl border border-[#e7e3da] bg-[#f8f7f5] p-5">
                                                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e7e3da] pb-3">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="rounded-lg bg-[#002147] px-2.5 py-1 font-mono text-xs font-bold text-[#f0a800]">
                                                            {trackedTicket.ticketRef}
                                                        </span>
                                                        <span
                                                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${getStatusPillClass(
                                                                trackedTicket.status
                                                            )}`}
                                                        >
                                                            {trackedTicket.status}
                                                        </span>
                                                        {trackedTicket.titleNumber && (
                                                            <Link
                                                                to={`/report/${encodeURIComponent(trackedTicket.titleNumber)}`}
                                                                className="rounded-md bg-white px-2.5 py-0.5 font-mono text-xs font-bold text-[#002147] ring-1 ring-[#e7e3da] hover:underline"
                                                            >
                                                                Parcel: {trackedTicket.titleNumber}
                                                            </Link>
                                                        )}
                                                    </div>
                                                    <span className="text-xs text-[#6e6248]">
                                                        {new Date(trackedTicket.createdAt).toLocaleString()}
                                                    </span>
                                                </div>

                                                <div>
                                                    <h3 className="text-sm font-bold text-[#002147]">
                                                        {trackedTicket.subject}
                                                    </h3>
                                                    <p className="mt-1 rounded-xl border border-[#e7e3da] bg-white p-3.5 text-sm leading-relaxed text-[#002147]">
                                                        {trackedTicket.message}
                                                    </p>
                                                </div>

                                                {trackedReplies.length > 0 ? (
                                                    <div className="space-y-2.5">
                                                        {trackedReplies.map((reply) => {
                                                            const isReg = reply.senderRole === 'Registrar';
                                                            return (
                                                                <div
                                                                    key={reply._id}
                                                                    className={`rounded-xl border p-3.5 ${
                                                                        isReg
                                                                            ? 'border-emerald-200 bg-emerald-50'
                                                                            : 'border-[#e7e3da] bg-white'
                                                                    }`}
                                                                >
                                                                    <div className="flex items-center justify-between gap-2 text-xs font-bold">
                                                                        <span className={isReg ? 'text-emerald-800 inline-flex items-center gap-1.5' : 'text-[#002147] inline-flex items-center gap-1.5'}>
                                                                            {isReg ? <ShieldCheck className="h-3.5 w-3.5" /> : <MessageSquare className="h-3.5 w-3.5 text-[#8d7f5e]" />}
                                                                            {isReg ? `Chief Registrar (${reply.senderName})` : reply.senderName}
                                                                        </span>
                                                                        <span className="text-[11px] font-normal text-[#6e6248]">
                                                                            {new Date(reply.createdAt).toLocaleString()}
                                                                        </span>
                                                                    </div>
                                                                    <p className="mt-1.5 text-sm leading-relaxed text-[#002147]">
                                                                        {reply.message}
                                                                    </p>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                ) : (
                                                    <p className="text-xs font-semibold text-[#6e6248]">
                                                        Your inquiry is queued in the Registrar Support Inbox and awaiting an official reply.
                                                    </p>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </section>
            </div>
        </Layout>
    );
}

export default ContactPage;
