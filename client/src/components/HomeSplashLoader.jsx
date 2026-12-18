import React, { useEffect, useState } from 'react';
import { LandGuardSymbol } from './BrandLogo';

let hasShownHomeSplash = false;

export default function HomeSplashLoader() {
    const [visible, setVisible] = useState(() => !hasShownHomeSplash);
    const [fading, setFading] = useState(false);

    useEffect(() => {
        if (!visible) return undefined;

        hasShownHomeSplash = true;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const fadeTimer = window.setTimeout(() => {
            setFading(true);
        }, 2600);

        const hideTimer = window.setTimeout(() => {
            setVisible(false);
            document.body.style.overflow = previousOverflow;
        }, 3000);

        return () => {
            window.clearTimeout(fadeTimer);
            window.clearTimeout(hideTimer);
            document.body.style.overflow = previousOverflow;
        };
    }, [visible]);

    if (!visible) return null;

    return (
        <div
            className={`fixed inset-0 z-[2000] flex flex-col items-center justify-center bg-[#f8f7f5] px-6 transition-opacity duration-400 ${
                fading ? 'pointer-events-none opacity-0' : 'opacity-100'
            }`}
            aria-label="Loading LandGuard Kenya"
        >
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
                <div className="absolute -top-24 -right-24 h-80 w-80 rounded-full bg-[#f0a800]/15 blur-[100px]" />
                <div className="absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-[#002147]/10 blur-[100px]" />
            </div>

            <div className="relative z-10 flex flex-col items-center text-center">
                <div className="flex h-28 w-28 items-center justify-center rounded-3xl border border-[#e7e3da] bg-white shadow-xl">
                    <LandGuardSymbol size={82} variant="default" className="animate-pulse" />
                </div>

                <div className="mt-5">
                    <p className="text-2xl font-black tracking-tight text-[#002147]">
                        Land<span className="text-[#f0a800]">Guard</span>
                    </p>
                    <p className="mt-1 text-[10px] font-bold tracking-[0.26em] text-[#8d7f5e] uppercase">
                        Kenya Title Registry
                    </p>
                </div>

                <div className="mt-7 h-1.5 w-56 overflow-hidden rounded-full bg-[#e7e3da] sm:w-64">
                    <div className="lg-splash-bar h-full rounded-full bg-gradient-to-r from-[#002147] via-[#003366] to-[#f0a800]" />
                </div>
            </div>
        </div>
    );
}
