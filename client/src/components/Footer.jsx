import React from 'react';
import { Link } from 'react-router-dom';
import BrandLogo from './BrandLogo';

export default function Footer() {
    return (
        <footer data-nav-theme="white" className="no-print border-t border-[#e7e3da] bg-white px-6 py-10">
            <div className="mx-auto flex max-w-7xl flex-col items-center gap-6 md:flex-row md:justify-between">
                <Link to="/" className="flex items-center">
                    <BrandLogo theme="light" size="sm" subtitle="Property Verification & Valuation" />
                </Link>

                <div className="flex flex-wrap justify-center gap-6 text-sm font-bold text-[#8d7f5e]">
                    <Link to="/" className="hover:text-[#002147] transition-colors">Home</Link>
                    <Link to="/about" className="hover:text-[#002147] transition-colors">About</Link>
                    <Link to="/help" className="hover:text-[#002147] transition-colors">Help Center</Link>
                    <Link to="/contact" className="hover:text-[#002147] transition-colors">Contact Us</Link>
                </div>

                <p className="text-xs font-semibold text-[#8d7f5e]">
                    © 2026 LandGuard Kenya. All rights reserved.
                </p>
            </div>
        </footer>
    );
}
