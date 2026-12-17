import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft, Search } from 'lucide-react';
import Layout from '../components/Layout';

export default function NotFoundPage() {
    return (
        <Layout>
            <div className="flex-1 flex items-center justify-center px-6 py-20">
                <div className="max-w-lg w-full bg-white rounded-3xl border border-[#e7e3da] p-10 text-center shadow-sm">
                    <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#f0a800]/20 text-[#002147]">
                        <ShieldAlert size={34} />
                    </div>
                    <p className="text-xs font-black uppercase tracking-widest text-[#f0a800] mb-2">Error 404</p>
                    <h1 className="text-3xl font-black text-[#002147] mb-3">Page Not Found</h1>
                    <p className="text-sm text-[#6e6248] mb-8 leading-relaxed">
                        The registry page or route you requested does not exist. Use the links below to return home or browse verified land listings.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-3 justify-center">
                        <Link
                            to="/"
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#002147] px-6 py-3 text-sm font-bold text-white hover:bg-[#003366]"
                        >
                            <ArrowLeft size={16} /> Back to Home
                        </Link>
                        <Link
                            to="/login"
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#f0a800] px-6 py-3 text-sm font-black text-[#002147] hover:bg-[#d69500]"
                        >
                            <Search size={16} /> Portal Sign In
                        </Link>
                    </div>
                </div>
            </div>
        </Layout>
    );
}
