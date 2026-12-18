import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';
import ScrollToTop from './components/ScrollToTop';
import SessionLockModal from './components/SessionLockModal';

import LandingPage from './pages/LandingPage';
import LoginRegisterPage from './pages/LoginRegisterPage';
import BuyerDashboardPage from './pages/BuyerDashboardPage';
import SellerUploadDeedPage from './pages/SellerUploadDeedPage';
import RegistrarVerificationPage from './pages/RegistrarVerificationPage';
import PropertyTrustReportPage from './pages/PropertyTrustReportPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import AboutPage from './pages/AboutPage';
import ContactPage from './pages/ContactPage';
import HelpCenterPage from './pages/HelpCenterPage';
import NotFoundPage from './pages/NotFoundPage';

function App() {
    return (
        <AuthProvider>
            <ToastProvider>
                <BrowserRouter>
                    <ScrollToTop />
                    <SessionLockModal />
                    <Routes>
                        {/* Pure Public Pages */}
                        <Route path="/" element={<LandingPage />} />
                        <Route path="/login" element={<LoginRegisterPage />} />
                        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                        <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
                        <Route path="/about" element={<AboutPage />} />
                        <Route path="/contact" element={<ContactPage />} />
                        <Route path="/help" element={<HelpCenterPage />} />

                        {/* Dedicated Role Dashboards */}
                        <Route
                            path="/buyer"
                            element={
                                <ProtectedRoute allowedRoles={['Buyer', 'Registrar']}>
                                    <BuyerDashboardPage />
                                </ProtectedRoute>
                            }
                        />
                        <Route
                            path="/seller"
                            element={
                                <ProtectedRoute allowedRoles={['Seller']}>
                                    <SellerUploadDeedPage />
                                </ProtectedRoute>
                            }
                        />
                        <Route
                            path="/registrar"
                            element={
                                <ProtectedRoute allowedRoles={['Registrar']}>
                                    <RegistrarVerificationPage />
                                </ProtectedRoute>
                            }
                        />

                        {/* Trust Report */}
                        <Route
                            path="/report"
                            element={
                                <ProtectedRoute>
                                    <PropertyTrustReportPage />
                                </ProtectedRoute>
                            }
                        />
                        <Route
                            path="/report/:titleNumber"
                            element={
                                <ProtectedRoute>
                                    <PropertyTrustReportPage />
                                </ProtectedRoute>
                            }
                        />

                        {/* Legacy Route Redirects */}
                        <Route path="/directory" element={<Navigate to="/buyer" replace />} />
                        <Route path="/seller-upload" element={<Navigate to="/seller" replace />} />
                        <Route path="/registrar-verify" element={<Navigate to="/registrar" replace />} />

                        <Route path="*" element={<NotFoundPage />} />
                    </Routes>
                </BrowserRouter>
            </ToastProvider>
        </AuthProvider>
    );
}

export default App;
