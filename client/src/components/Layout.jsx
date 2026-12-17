import React from 'react';
import Navbar from './Navbar';
import Footer from './Footer';

export default function Layout({ children, overlayHeader = false }) {
    return (
        <div className="flex min-h-screen w-full flex-col bg-[#f8f7f5] text-[#181610]">
            <Navbar overlay={overlayHeader} />
            <main className="flex flex-1 flex-col">
                {children}
            </main>
            <Footer />
        </div>
    );
}
