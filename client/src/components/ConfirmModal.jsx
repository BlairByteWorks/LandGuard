import React, { useState } from 'react';
import { X, AlertTriangle, Loader2 } from 'lucide-react';

function ConfirmModalBody({
    title,
    description,
    confirmLabel,
    confirmTone,
    requireInput,
    inputLabel,
    inputPlaceholder,
    minLength,
    isLoading,
    onConfirm,
    onClose
}) {
    const [inputValue, setInputValue] = useState('');
    const [validationError, setValidationError] = useState('');

    const handleSubmit = (e) => {
        e.preventDefault();
        if (requireInput) {
            const trimmed = inputValue.trim();
            if (trimmed.length < Math.max(1, minLength)) {
                setValidationError(
                    minLength > 0
                        ? `Please enter at least ${minLength} characters.`
                        : 'This field is required.'
                );
                return;
            }
            onConfirm(trimmed);
            return;
        }
        onConfirm();
    };

    const confirmBtnClass = confirmTone === 'danger'
        ? 'bg-red-600 hover:bg-red-700 text-white'
        : 'bg-[#002147] hover:bg-[#003366] text-white';

    return (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-[#002147]/70 backdrop-blur-sm p-4">
            <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl border border-[#e7e3da] overflow-hidden">
                <div className="flex items-center justify-between px-6 py-4 border-b border-[#e7e3da] bg-[#f8f7f5]">
                    <div className="flex items-center gap-2.5">
                        <div className={`p-2 rounded-lg ${confirmTone === 'danger' ? 'bg-red-100 text-red-600' : 'bg-[#f0a800]/20 text-[#002147]'}`}>
                            <AlertTriangle size={18} />
                        </div>
                        <h3 className="text-base font-black text-[#002147]">{title}</h3>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="text-slate-400 hover:text-slate-700 p-1 rounded-lg cursor-pointer"
                        aria-label="Close modal"
                    >
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    {description && (
                        <p className="text-sm text-slate-600 leading-relaxed">{description}</p>
                    )}

                    {requireInput && (
                        <div>
                            {inputLabel && (
                                <label className="block text-xs font-bold uppercase tracking-wider text-[#002147] mb-2">
                                    {inputLabel}
                                </label>
                            )}
                            <textarea
                                rows={3}
                                value={inputValue}
                                onChange={(e) => {
                                    setInputValue(e.target.value);
                                    if (validationError) setValidationError('');
                                }}
                                placeholder={inputPlaceholder}
                                className="w-full rounded-xl border-2 border-[#e7e3da] bg-[#f8f7f5] px-4 py-3 text-sm text-[#002147] focus:border-[#f0a800] focus:outline-none"
                            />
                            {validationError && (
                                <p className="text-xs font-bold text-red-600 mt-1.5">{validationError}</p>
                            )}
                        </div>
                    )}

                    <div className="flex items-center justify-end gap-3 pt-2">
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
                            disabled={isLoading}
                            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-colors disabled:opacity-60 cursor-pointer ${confirmBtnClass}`}
                        >
                            {isLoading && <Loader2 size={16} className="animate-spin" />}
                            {confirmLabel}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default function ConfirmModal({
    isOpen,
    confirmLabel = 'Confirm',
    confirmTone = 'danger',
    requireInput = false,
    inputLabel = '',
    inputPlaceholder = '',
    minLength = 0,
    isLoading = false,
    ...rest
}) {
    if (!isOpen) return null;

    return (
        <ConfirmModalBody
            confirmLabel={confirmLabel}
            confirmTone={confirmTone}
            requireInput={requireInput}
            inputLabel={inputLabel}
            inputPlaceholder={inputPlaceholder}
            minLength={minLength}
            isLoading={isLoading}
            {...rest}
        />
    );
}
