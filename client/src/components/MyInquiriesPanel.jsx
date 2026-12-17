import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    CheckCircle2,
    Clock,
    Loader2,
    Mail,
    MessageSquare,
    Plus,
    Send,
    ShieldCheck,
    X,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';

const SUBJECT_OPTIONS = [
    'Title Verification Inquiry',
    'Rejected Listing Clarification',
    'Official Certificate & Seal Issue',
    'Buyer / Seller Account Access',
    'Report Suspected Fraudulent Listing',
];

function getStatusBadgeClass(status) {
    if (status === 'Resolved') {
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    }
    if (status === 'Reviewed') {
        return 'bg-blue-50 text-blue-700 border-blue-200';
    }
    return 'bg-amber-50 text-amber-800 border-amber-200';
}

function getNormalizedReplies(ticket) {
    if (Array.isArray(ticket.replies) && ticket.replies.length > 0) {
        return ticket.replies;
    }
    if (ticket.registrarReply) {
        return [
            {
                _id: `${ticket._id}-legacy-reply`,
                senderName: ticket.repliedBy || 'Chief Registrar',
                senderRole: 'Registrar',
                message: ticket.registrarReply,
                createdAt: ticket.repliedAt || ticket.updatedAt,
            },
        ];
    }
    return [];
}

function MyInquiriesPanel({ onCountChange }) {
    const { user } = useAuth();
    const { showToast } = useToast();

    const [inquiries, setInquiries] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showNewForm, setShowNewForm] = useState(false);

    const [subject, setSubject] = useState(SUBJECT_OPTIONS[0]);
    const [titleNumber, setTitleNumber] = useState('');
    const [message, setMessage] = useState('');
    const [submittingNew, setSubmittingNew] = useState(false);

    const [followupDrafts, setFollowupDrafts] = useState({});
    const [sendingFollowupId, setSendingFollowupId] = useState(null);

    const loadInquiries = useCallback(async () => {
        setLoading(true);
        try {
            const { data } = await api.get('/contact/mine');
            const list = Array.isArray(data) ? data : [];
            setInquiries(list);
            if (typeof onCountChange === 'function') {
                const repliedCount = list.filter(
                    (t) => getNormalizedReplies(t).some((r) => r.senderRole === 'Registrar') || t.status === 'Resolved'
                ).length;
                onCountChange({ total: list.length, replied: repliedCount });
            }
        } catch (err) {
            showToast(err?.response?.data?.message || 'Unable to load your support inquiries.', 'error');
        } finally {
            setLoading(false);
        }
    }, [onCountChange, showToast]);

    useEffect(() => {
        loadInquiries();
    }, [loadInquiries]);

    const handleCreateInquiry = async (e) => {
        e.preventDefault();
        if (message.trim().length < 10) {
            showToast('Please enter at least 10 characters describing your inquiry.', 'warning');
            return;
        }

        setSubmittingNew(true);
        try {
            const { data } = await api.post('/contact', {
                name: user?.name || 'LandGuard Member',
                email: user?.email || '',
                subject,
                titleNumber: titleNumber.trim(),
                message: message.trim(),
            });
            showToast(
                `Inquiry ${data.ticketRef || ''} routed to the Registrar Support Inbox.`,
                'success'
            );
            setTitleNumber('');
            setMessage('');
            setShowNewForm(false);
            await loadInquiries();
        } catch (err) {
            showToast(err?.response?.data?.message || 'Failed to submit inquiry.', 'error');
        } finally {
            setSubmittingNew(false);
        }
    };

    const handleSendFollowup = async (e, ticketId) => {
        e.preventDefault();
        const draft = String(followupDrafts[ticketId] || '').trim();
        if (draft.length < 5) {
            showToast('Please enter at least 5 characters for your follow-up.', 'warning');
            return;
        }

        setSendingFollowupId(ticketId);
        try {
            const { data } = await api.post(`/contact/${ticketId}/followup`, { message: draft });
            setInquiries((prev) =>
                prev.map((item) => (item._id === ticketId ? data.inquiry : item))
            );
            setFollowupDrafts((prev) => ({ ...prev, [ticketId]: '' }));
            showToast('Follow-up sent to the Registrar Support Inbox.', 'success');
        } catch (err) {
            showToast(err?.response?.data?.message || 'Failed to send follow-up.', 'error');
        } finally {
            setSendingFollowupId(null);
        }
    };

    return (
        <div className="space-y-6">
            {/* Header Card */}
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#e7e3da] bg-white p-6 shadow-sm sm:flex-row sm:items-center">
                <div>
                    <div className="flex items-center gap-2.5">
                        <h2 className="text-xl font-black text-[#002147] sm:text-2xl">
                            My Support Inquiries
                        </h2>
                        <span className="rounded-full bg-[#f8f7f5] px-2.5 py-0.5 text-xs font-bold text-[#002147] ring-1 ring-[#e7e3da]">
                            {inquiries.length} {inquiries.length === 1 ? 'Ticket' : 'Tickets'}
                        </span>
                    </div>
                    <p className="mt-1 text-sm text-[#6e6248]">
                        Track inquiries routed to the Chief Registrar Support Inbox, read official responses, and send follow-ups.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => setShowNewForm((prev) => !prev)}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl bg-[#002147] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#003366]"
                >
                    {showNewForm ? (
                        <>
                            <X size={15} /> Close Form
                        </>
                    ) : (
                        <>
                            <Plus size={15} className="text-[#f0a800]" /> New Inquiry
                        </>
                    )}
                </button>
            </div>

            {/* Inline New Inquiry Form */}
            {showNewForm && (
                <form
                    onSubmit={handleCreateInquiry}
                    className="space-y-4 rounded-2xl border border-[#002147]/20 bg-white p-6 shadow-sm"
                >
                    <div className="border-b border-[#e7e3da] pb-3">
                        <h3 className="text-base font-bold text-[#002147]">
                            Submit New Inquiry to Registrar Desk
                        </h3>
                        <p className="text-xs text-[#6e6248]">
                            Sent directly under your verified account ({user?.email}).
                        </p>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label className="block text-xs font-bold tracking-wider text-[#8d7f5e] uppercase">
                                Inquiry Category
                            </label>
                            <select
                                value={subject}
                                onChange={(e) => setSubject(e.target.value)}
                                className="mt-1.5 w-full rounded-xl border border-[#e7e3da] bg-[#f8f7f5] px-3.5 py-2.5 text-sm font-semibold text-[#002147] focus:border-[#002147] focus:bg-white focus:outline-none"
                            >
                                {SUBJECT_OPTIONS.map((opt) => (
                                    <option key={opt} value={opt}>
                                        {opt}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-xs font-bold tracking-wider text-[#8d7f5e] uppercase">
                                Title / Parcel Number (Optional)
                            </label>
                            <input
                                type="text"
                                value={titleNumber}
                                onChange={(e) => setTitleNumber(e.target.value)}
                                placeholder="e.g., LR-20418/NBO"
                                className="mt-1.5 w-full rounded-xl border border-[#e7e3da] bg-[#f8f7f5] px-3.5 py-2.5 text-sm font-semibold text-[#002147] uppercase placeholder:normal-case focus:border-[#002147] focus:bg-white focus:outline-none"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-bold tracking-wider text-[#8d7f5e] uppercase">
                            Message Details
                        </label>
                        <textarea
                            rows={4}
                            required
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            placeholder="Explain your verification question, parcel concern, or document issue..."
                            className="mt-1.5 w-full rounded-xl border border-[#e7e3da] bg-[#f8f7f5] px-3.5 py-2.5 text-sm text-[#002147] focus:border-[#002147] focus:bg-white focus:outline-none"
                        />
                    </div>

                    <div className="flex items-center justify-end gap-3">
                        <button
                            type="button"
                            onClick={() => setShowNewForm(false)}
                            className="cursor-pointer rounded-xl border border-[#e7e3da] px-4 py-2 text-xs font-bold text-[#6e6248] hover:bg-[#f8f7f5]"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={submittingNew}
                            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#f0a800] px-5 py-2.5 text-xs font-black text-[#002147] hover:bg-[#d69500] disabled:opacity-60"
                        >
                            {submittingNew ? (
                                <Loader2 size={14} className="animate-spin" />
                            ) : (
                                <Send size={14} />
                            )}
                            Send to Registrar Inbox
                        </button>
                    </div>
                </form>
            )}

            {/* Ticket Cards */}
            {loading ? (
                <div className="rounded-2xl border border-[#e7e3da] bg-white p-12 text-center shadow-sm">
                    <Loader2 size={28} className="mx-auto animate-spin text-[#002147]" />
                    <p className="mt-2 text-sm font-semibold text-[#6e6248]">
                        Loading your support tickets...
                    </p>
                </div>
            ) : inquiries.length === 0 ? (
                <div className="rounded-2xl border border-[#e7e3da] bg-white p-12 text-center shadow-sm">
                    <Mail size={36} className="mx-auto text-[#8d7f5e]" />
                    <h3 className="mt-3 text-base font-bold text-[#002147]">
                        No Support Inquiries Yet
                    </h3>
                    <p className="mx-auto mt-1 max-w-md text-sm text-[#6e6248]">
                        Need clarification on a parcel listing, Trust Report, or deed inspection? Open a ticket directly with the Chief Registrar desk.
                    </p>
                    <button
                        type="button"
                        onClick={() => setShowNewForm(true)}
                        className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#f0a800] px-5 py-2.5 text-xs font-black text-[#002147] hover:bg-[#d69500]"
                    >
                        <Plus size={14} /> Start First Inquiry
                    </button>
                </div>
            ) : (
                <div className="space-y-4">
                    {inquiries.map((ticket) => {
                        const thread = getNormalizedReplies(ticket);
                        const hasRegistrarReply = thread.some((r) => r.senderRole === 'Registrar');

                        return (
                            <article
                                key={ticket._id}
                                className="rounded-2xl border border-[#e7e3da] bg-white p-6 shadow-sm"
                            >
                                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#e7e3da] pb-4">
                                    <div className="space-y-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="rounded-lg bg-[#002147] px-2.5 py-1 font-mono text-xs font-bold text-[#f0a800]">
                                                {ticket.ticketRef}
                                            </span>
                                            <span
                                                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${getStatusBadgeClass(
                                                    ticket.status
                                                )}`}
                                            >
                                                {ticket.status === 'Resolved' ? (
                                                    <CheckCircle2 size={12} />
                                                ) : (
                                                    <Clock size={12} />
                                                )}
                                                {ticket.status}
                                            </span>
                                            {ticket.titleNumber && (
                                                <Link
                                                    to={`/report/${encodeURIComponent(ticket.titleNumber)}`}
                                                    className="rounded-md bg-[#f8f7f5] px-2.5 py-0.5 font-mono text-xs font-bold text-[#002147] ring-1 ring-[#e7e3da] hover:border-[#f0a800] hover:underline"
                                                >
                                                    Parcel: {ticket.titleNumber}
                                                </Link>
                                            )}
                                        </div>
                                        <h3 className="text-base font-bold text-[#002147]">
                                            {ticket.subject}
                                        </h3>
                                    </div>

                                    <span className="text-xs font-medium text-[#8d7f5e]">
                                        Submitted {new Date(ticket.createdAt).toLocaleString()}
                                    </span>
                                </div>

                                {/* Original Message */}
                                <div className="mt-4 rounded-xl border border-[#e7e3da] bg-[#f8f7f5] p-4">
                                    <div className="flex items-center justify-between text-xs font-bold text-[#8d7f5e]">
                                        <span>Your Initial Inquiry</span>
                                        <span>{ticket.email}</span>
                                    </div>
                                    <p className="mt-1.5 text-sm leading-relaxed text-[#002147]">
                                        {ticket.message}
                                    </p>
                                </div>

                                {/* Replies Thread */}
                                {thread.length > 0 ? (
                                    <div className="mt-4 space-y-3">
                                        {thread.map((reply) => {
                                            const isRegistrar = reply.senderRole === 'Registrar';
                                            return (
                                                <div
                                                    key={reply._id}
                                                    className={`rounded-xl border p-4 ${
                                                        isRegistrar
                                                            ? 'border-emerald-200 bg-emerald-50/70'
                                                            : 'border-[#e7e3da] bg-[#f8f7f5]'
                                                    }`}
                                                >
                                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                                        <span
                                                            className={`inline-flex items-center gap-1.5 text-xs font-black uppercase ${
                                                                isRegistrar ? 'text-emerald-800' : 'text-[#002147]'
                                                            }`}
                                                        >
                                                            {isRegistrar ? (
                                                                <>
                                                                    <ShieldCheck size={14} className="text-emerald-700" />
                                                                    Chief Registrar Official Reply ({reply.senderName})
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <MessageSquare size={13} className="text-[#8d7f5e]" />
                                                                    Your Follow-Up ({reply.senderName})
                                                                </>
                                                            )}
                                                        </span>
                                                        <span className="text-[11px] font-medium text-[#6e6248]">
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
                                    <p className="mt-3 text-xs font-medium text-[#8d7f5e]">
                                        {hasRegistrarReply
                                            ? ''
                                            : 'Awaiting review by the Chief Registrar Support Desk.'}
                                    </p>
                                )}

                                {/* Follow-up Input */}
                                <form
                                    onSubmit={(e) => handleSendFollowup(e, ticket._id)}
                                    className="mt-4 flex flex-col gap-2 border-t border-[#e7e3da] pt-4 sm:flex-row"
                                >
                                    <input
                                        type="text"
                                        value={followupDrafts[ticket._id] || ''}
                                        onChange={(e) =>
                                            setFollowupDrafts((prev) => ({
                                                ...prev,
                                                [ticket._id]: e.target.value,
                                            }))
                                        }
                                        placeholder="Write a follow-up note to the Registrar desk..."
                                        className="flex-1 rounded-xl border border-[#e7e3da] bg-[#f8f7f5] px-3.5 py-2 text-sm text-[#002147] focus:border-[#002147] focus:bg-white focus:outline-none"
                                    />
                                    <button
                                        type="submit"
                                        disabled={sendingFollowupId === ticket._id}
                                        className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#002147] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#003366] disabled:opacity-60"
                                    >
                                        {sendingFollowupId === ticket._id ? (
                                            <Loader2 size={14} className="animate-spin" />
                                        ) : (
                                            <Send size={13} className="text-[#f0a800]" />
                                        )}
                                        Send Follow-Up
                                    </button>
                                </form>
                            </article>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

export default MyInquiriesPanel;
