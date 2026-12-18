import React, { useState } from 'react';
import { Image as ImageIcon, ChevronLeft, ChevronRight, X, Maximize2 } from 'lucide-react';
import { UNSPLASH_PROPERTY_IMAGES } from '../utils/kenyaLocations';

const GALLERY_FALLBACK = UNSPLASH_PROPERTY_IMAGES.residential[0];

export default function PropertyImageGallery({ images = [], title = 'Property Visuals', fallbackSrc = GALLERY_FALLBACK }) {
    const validImages = Array.isArray(images) ? images.filter(Boolean) : [];
    const [activeIndex, setActiveIndex] = useState(0);
    const [lightboxOpen, setLightboxOpen] = useState(false);

    if (validImages.length === 0) {
        return (
            <div className="bg-white rounded-2xl border border-[#e7e3da] p-8 text-center flex flex-col items-center justify-center min-h-[220px]">
                <div className="h-12 w-12 rounded-xl bg-[#f8f7f5] border border-[#e7e3da] flex items-center justify-center text-[#8d7f5e] mb-3">
                    <ImageIcon size={24} />
                </div>
                <p className="text-sm font-bold text-[#002147]">No Site Photos Attached</p>
                <p className="text-xs text-[#8d7f5e] mt-1">
                    Parcel photos uploaded by the seller or registrar appear here.
                </p>
            </div>
        );
    }

    const safeIndex = Math.min(activeIndex, validImages.length - 1);
    const activeSrc = validImages[safeIndex];

    const goPrev = () => setActiveIndex((prev) => (prev - 1 + validImages.length) % validImages.length);
    const goNext = () => setActiveIndex((prev) => (prev + 1) % validImages.length);

    return (
        <div className="bg-white rounded-2xl border border-[#e7e3da] overflow-hidden shadow-sm">
            <div className="relative aspect-[16/9] bg-[#002147]/5 overflow-hidden group">
                <img
                    src={activeSrc}
                    alt={`${title} view ${safeIndex + 1}`}
                    onClick={() => setLightboxOpen(true)}
                    onError={(e) => {
                        if (e.currentTarget.dataset.fallback) return;
                        e.currentTarget.dataset.fallback = '1';
                        e.currentTarget.src = fallbackSrc || GALLERY_FALLBACK;
                    }}
                    className="w-full h-full object-cover cursor-zoom-in transition-transform duration-300 group-hover:scale-[1.02]"
                />

                <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    className="no-print absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-lg bg-[#002147]/85 backdrop-blur-sm px-3 py-1.5 text-xs font-bold text-white hover:bg-[#002147] cursor-pointer"
                >
                    <Maximize2 size={13} /> Enlarge ({safeIndex + 1}/{validImages.length})
                </button>

                {validImages.length > 1 && (
                    <>
                        <button
                            type="button"
                            onClick={goPrev}
                            className="no-print absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-[#002147] shadow hover:bg-white cursor-pointer"
                            aria-label="Previous photo"
                        >
                            <ChevronLeft size={18} />
                        </button>
                        <button
                            type="button"
                            onClick={goNext}
                            className="no-print absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-[#002147] shadow hover:bg-white cursor-pointer"
                            aria-label="Next photo"
                        >
                            <ChevronRight size={18} />
                        </button>
                    </>
                )}
            </div>

            {validImages.length > 1 && (
                <div className="no-print p-3 bg-[#f8f7f5] border-t border-[#e7e3da] flex items-center gap-2.5 overflow-x-auto">
                    {validImages.map((src, idx) => (
                        <button
                            key={`${src.slice(0, 30)}-${idx}`}
                            type="button"
                            onClick={() => setActiveIndex(idx)}
                            className={`h-14 w-20 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer transition-all ${
                                idx === safeIndex ? 'border-[#f0a800] ring-2 ring-[#f0a800]/30' : 'border-transparent opacity-70 hover:opacity-100'
                            }`}
                        >
                            <img src={src} alt={`Thumbnail ${idx + 1}`} className="w-full h-full object-cover" />
                        </button>
                    ))}
                </div>
            )}

            {lightboxOpen && (
                <div className="fixed inset-0 z-[130] bg-black/90 flex items-center justify-center p-4">
                    <button
                        type="button"
                        onClick={() => setLightboxOpen(false)}
                        className="absolute top-4 right-4 rounded-full bg-white/15 p-2.5 text-white hover:bg-white/25 cursor-pointer"
                        aria-label="Close lightbox"
                    >
                        <X size={24} />
                    </button>

                    {validImages.length > 1 && (
                        <button
                            type="button"
                            onClick={goPrev}
                            className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-white/15 p-3 text-white hover:bg-white/25 cursor-pointer"
                            aria-label="Previous photo"
                        >
                            <ChevronLeft size={24} />
                        </button>
                    )}

                    <img
                        src={activeSrc}
                        alt={`${title} enlarged`}
                        onError={(e) => {
                            if (e.currentTarget.dataset.fallback) return;
                            e.currentTarget.dataset.fallback = '1';
                            e.currentTarget.src = fallbackSrc || GALLERY_FALLBACK;
                        }}
                        className="max-h-[86vh] max-w-[90vw] rounded-xl object-contain shadow-2xl"
                    />

                    {validImages.length > 1 && (
                        <button
                            type="button"
                            onClick={goNext}
                            className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-white/15 p-3 text-white hover:bg-white/25 cursor-pointer"
                            aria-label="Next photo"
                        >
                            <ChevronRight size={24} />
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}
