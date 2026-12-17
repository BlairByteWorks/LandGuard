import React, { useId } from 'react';

export function LandGuardSymbol({ size = 40, variant = 'default', className = '' }) {
    const rawId = useId();
    const maskId = `lg-seal-${rawId.replace(/:/g, '')}`;

    if (variant === 'tile') {
        return (
            <img
                src="/brand/landguard-seal-app-icon.svg"
                alt="LandGuard Symbol"
                width={size}
                height={size}
                style={{ width: size, height: size }}
                className={`shrink-0 ${className}`}
            />
        );
    }

    if (variant === 'default') {
        return (
            <img
                src="/brand/landguard-seal-symbol.svg"
                alt="LandGuard Symbol"
                width={size}
                height={size}
                style={{ width: size, height: size }}
                className={`shrink-0 ${className}`}
            />
        );
    }

    const circleFill = variant === 'dark' ? '#F0A800' : '#002147';
    const checkFill = variant === 'mono' ? '#002147' : '#F0A800';

    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 64 64"
            width={size}
            height={size}
            fill="none"
            className={`shrink-0 ${className}`}
            aria-hidden="true"
        >
            <g>
                <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">
                    <path d="M32 4 A28 28 0 1 1 31.99 4 Z" fill="white" />
                    <g transform="translate(0 -3)">
                        <path d="M0 23.7 L64 17.3" stroke="black" strokeWidth="2.5" fill="none" />
                        <path d="M28.45 0 L31.05 21.5" stroke="black" strokeWidth="2.5" fill="none" />
                        <path d="M25 64 L64 25" stroke="black" strokeWidth="2.5" fill="none" />
                        <polygon
                            points="20.12,35.88 27,42.76 42.88,26.88 48.54,25.46 47.12,31.12 27,51.24 15.88,40.12"
                            fill="black"
                            stroke="black"
                            strokeWidth="5"
                            strokeLinejoin="miter"
                        />
                    </g>
                </mask>
                <rect width="64" height="64" fill={circleFill} mask={`url(#${maskId})`} />
                <polygon
                    points="20.12,35.88 27,42.76 42.88,26.88 48.54,25.46 47.12,31.12 27,51.24 15.88,40.12"
                    fill={checkFill}
                    transform="translate(0 -3)"
                />
            </g>
        </svg>
    );
}

const LOCKUP_HEIGHT_MAP = {
    sm: 'h-11',
    md: 'h-12 sm:h-14',
    lg: 'h-14 sm:h-16'
};

const SIZE_MAP = {
    sm: { icon: 34, title: 'text-lg', sub: 'text-[9.5px]' },
    md: { icon: 40, title: 'text-xl', sub: 'text-[10px]' },
    lg: { icon: 46, title: 'text-2xl', sub: 'text-[11px]' }
};

export default function BrandLogo({
    theme = 'light',
    subtitle = 'Kenya Title Registry',
    size = 'md',
    showSubtitle = true,
    transparentDark = false,
    className = ''
}) {
    const isDark = theme === 'dark';

    // Use the exact Figma horizontal lockup SVG when showing the primary registry lockup
    if (showSubtitle && subtitle === 'Kenya Title Registry' && !(isDark && transparentDark)) {
        const lockupSrc = isDark
            ? '/brand/landguard-seal-lockup-horizontal-reversed.svg'
            : '/brand/landguard-seal-lockup-horizontal.svg';
        const heightClass = LOCKUP_HEIGHT_MAP[size] || LOCKUP_HEIGHT_MAP.md;

        return (
            <img
                src={lockupSrc}
                alt="LandGuard — Kenya Title Registry"
                className={`${heightClass} w-auto object-contain select-none ${isDark ? 'rounded-xl' : ''} ${className}`}
            />
        );
    }

    const dims = SIZE_MAP[size] || SIZE_MAP.md;

    return (
        <div className={`inline-flex items-center gap-3 ${className}`}>
            <LandGuardSymbol
                size={dims.icon}
                variant={isDark ? 'dark' : 'default'}
            />
            <div className="flex flex-col">
                <span className={`${dims.title} font-black tracking-tight leading-none ${isDark ? 'text-white' : 'text-[#002147]'}`}>
                    Land<span className="text-[#f0a800]">Guard</span>
                </span>
                {showSubtitle && subtitle && (
                    <span className={`${dims.sub} font-bold uppercase tracking-[0.18em] mt-1 leading-none ${isDark ? 'text-slate-300' : 'text-[#8d7f5e]'}`}>
                        {subtitle}
                    </span>
                )}
            </div>
        </div>
    );
}
