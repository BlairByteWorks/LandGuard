import React, { useState } from 'react';
import { X, XCircle, AlertTriangle, Loader2, ShieldAlert } from 'lucide-react';

const REJECTION_GROUNDS = [
    'Missing Official Registrar Seal / Stamp',
    'Illegible or Incomplete Deed Scan',
    'Ownership / Seller Identity Mismatch',
    'Duplicate Allocation / Double Registration',
    'Incorrect Parcel Area or Coordinates',
    'Suspected Forgery / Altered Document',
    'Unresolved Encumbrance or Caveat',
    'Other Registry Discrepancy'
];

const MIN_REASON_LENGTH = 15;

function RejectModalBody({
    property,
    mode,
    initialCategory,
    initialReason,
    isLoading,
    onConfirm,
    onClose
}) {
    const [category, setCategory] = useState(initialCategory || '');
    const [reason, setReason] = useState(initialReason || '');
    const [error, setError] = useState('');

    const trimmedReason = reason.trim();
    const isValid = Boolean(category) && trimmedReason.length >= MIN_REASON_LENGTH;

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!category) {
            setError('Please select a formal rejection ground before proceeding.');
            return;
        }
        if (trimmedReason.length < MIN_REASON_LENGTH) {
            setError(`Please provide a clear written explanation (at least ${MIN_REASON_LENGTH} characters).`);
            return;
        }
        onConfirm({ category, reason: trimmedReason });
    };

    const ownerName = property?.ownerDisplayName || property?.currentOwnerID?.name || 'Registered Seller';

    return (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-[#002147]/75 backdrop-blur-sm p-4">
            <div className="bg-white rounded-2xl w-full max-w-xl shadow-2xl border border-[#e7e3da] overflow-hidden max-h-[92vh] flex flex-col">
                <div className="flex items-center justify-between px-6 py-4 border-b border-[#e7e3da] bg-red-50/70">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-xl bg-red-600 text-white">
                            <XCircle size={20} />
                        </div>
                        <div>
                            <h3 className="text-base font-black text-[#002147] leading-none">
                                {mode === 'edit'
                                    ? `Document Rejection Reason — ${property?.titleNumber || ''}`
                                    : `Reject Submission — ${property?.titleNumber || ''}`}
                            </h3>
                            <p className="text-xs text-[#6e6248] mt-1 font-medium">
                                {property?.locationWard}, {property?.county || 'Nairobi'} • Seller: {ownerName}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg cursor-pointer"
                        aria-label="Close modal"
                    >
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto">
                    <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 flex items-start gap-2.5 text-xs text-amber-900">
                        <ShieldAlert size={17} className="shrink-0 mt-0.5 text-amber-700" />
                        <p className="leading-relaxed font-medium">
                            Every rejection must state an official ground and clear explanation. This record is logged permanently in the Chain of Custody and displayed to the Seller and Buyers.
                        </p>
                    </div>

                    <div>
                        <label className="block text-xs font-black uppercase tracking-wider text-[#002147] mb-2">
                            1. Official Rejection Ground *
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {REJECTION_GROUNDS.map((ground) => {
                                const selected = category === ground;
                                return (
                                    <button
                                        key={ground}
                                        type="button"
                                        onClick={() => {
                                            setCategory(ground);
                                            if (error) setError('');
                                        }}
                                        className={`text-left px-3 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                                            selected
                                                ? 'bg-[#002147] text-white border-[#002147] shadow-sm'
                                                : 'bg-[#f8f7f5] text-[#002147] border-[#e7e3da] hover:border-[#f0a800]'
                                        }`}
                                    >
                                        {ground}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div>
                        <div className="flex items-center justify-between mb-1.5">
                            <label className="text-xs font-black uppercase tracking-wider text-[#002147]">
                                2. Clear Written Explanation *
                            </label>
                            <span className={`text-[11px] font-bold ${
                                trimmedReason.length >= MIN_REASON_LENGTH ? 'text-green-700' : 'text-[#8d7f5e]'
                            }`}>
                                {trimmedReason.length} / {MIN_REASON_LENGTH} min chars
                            </span>
                        </div>
                        <textarea
                            rows={4}
                            value={reason}
                            onChange={(e) => {
                                setReason(e.target.value);
                                if (error) setError('');
                            }}
                            placeholder="State clearly why this property cannot be verified and what the seller must correct (e.g., 'Deed scan on page 1 is missing the Registrar stamp and the parcel acreage does not match Ministry Folio 441.')."
                            className="w-full rounded-xl border-2 border-[#e7e3da] bg-[#f8f7f5] px-4 py-3 text-sm text-[#002147] focus:border-[#f0a800] focus:outline-none resize-none"
                        />
                    </div>

                    {error && (
                        <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 flex items-center gap-2 text-xs font-bold text-red-700">
                            <AlertTriangle size={15} className="shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                    <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#e7e3da]">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isLoading}
                            className="px-4 py-2.5 rounded-xl border border-[#e7e3da] text-sm font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isLoading || !isValid}
                            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-black bg-red-600 hover:bg-red-700 text-white transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                        >
                            {isLoading && <Loader2 size={16} className="animate-spin" />}
                            {mode === 'edit' ? 'Save Official Reason' : 'Confirm Rejection'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default function RejectPropertyModal({
    isOpen,
    property,
    mode = 'reject',
    initialCategory = '',
    initialReason = '',
    isLoading = false,
    onConfirm,
    onClose
}) {
    if (!isOpen || !property) return null;

    return (
        <RejectModalBody
            key={`${property._id}-${mode}`}
            property={property}
            mode={mode}
            initialCategory={initialCategory}
            initialReason={initialReason}
            isLoading={isLoading}
            onConfirm={onConfirm}
            onClose={onClose}
        />
    );
}
