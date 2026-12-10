import React, { Suspense, lazy, useEffect } from 'react';
import { flushSync } from 'react-dom';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { AdminAuthProvider } from './context/AdminAuthContext';
import { SiteConfigProvider } from './context/SiteConfigContext';
import { BookingProvider } from './context/BookingContext';
import { ReviewsProvider } from './context/ReviewsContext';
import { ShortlistProvider } from './context/ShortlistContext';
import { ToastProvider } from './context/ToastContext';
import { initGA, trackPageView } from './lib/analytics';
import ScrollToTop from './components/common/ScrollToTop';
import FullScreenLoader from './components/loaders/FullScreenLoader';
import TopProgressBar from './components/loaders/TopProgressBar';
import ProtectedRoute from './components/auth/ProtectedRoute';
import AppErrorBoundary from './components/common/AppErrorBoundary';

// Eager initial route for fast LCP
import Home from './pages/public/Home';

// Secondary Public pages (lazy-loaded)
const Services = lazy(() => import('./pages/public/Services'));
const ServiceDetail = lazy(() => import('./pages/public/ServiceDetail'));
const About = lazy(() => import('./pages/public/About'));
const Gallery = lazy(() => import('./pages/public/Gallery'));
const GalleryViewer = lazy(() => import('./pages/public/GalleryViewer'));
const Offers = lazy(() => import('./pages/public/Offers'));
const Contact = lazy(() => import('./pages/public/Contact'));
const EnquiryResult = lazy(() => import('./pages/public/EnquiryResult'));
const FAQ = lazy(() => import('./pages/public/FAQ'));
const BookingHelp = lazy(() => import('./pages/public/BookingHelp'));
const TrackBooking = lazy(() => import('./pages/public/TrackBooking'));
const LegalHub = lazy(() => import('./pages/public/LegalHub'));
const Maintenance = lazy(() => import('./pages/public/Maintenance'));
const OccasionLanding = lazy(() => import('./pages/public/OccasionLanding'));
const GuidesHub = lazy(() => import('./pages/public/GuidesHub'));
const GuideArticle = lazy(() => import('./pages/public/GuideArticle'));
const PartnerBrandKit = lazy(() => import('./pages/public/PartnerBrandKit'));
const ShareBookingPass = lazy(() => import('./pages/public/ShareBookingPass'));
const NotFound = lazy(() => import('./pages/public/NotFound'));

// Secondary Booking pages (Step-1 redirects legacy /booking/draping)
const PrePleatingStep1 = lazy(() => import('./pages/booking/PrePleatingStep1'));
const PrePleatingStep2 = lazy(() => import('./pages/booking/PrePleatingStep2'));
const PrePleatingStep3 = lazy(() => import('./pages/booking/PrePleatingStep3'));
const PrePleatingStep4 = lazy(() => import('./pages/booking/PrePleatingStep4'));
const DrapingStep1 = lazy(() => import('./pages/booking/DrapingStep1'));
const DrapingStep2 = lazy(() => import('./pages/booking/DrapingStep2'));
const DrapingStep3 = lazy(() => import('./pages/booking/DrapingStep3'));
const DrapingStep4 = lazy(() => import('./pages/booking/DrapingStep4'));
const BookingSuccess = lazy(() => import('./pages/booking/BookingSuccess'));
const ErrorRecovery = lazy(() => import('./pages/booking/ErrorRecovery'));

// Admin pages (lazy-loaded)
const AdminLogin = lazy(() => import('./pages/admin/AdminLogin'));
const ForgotPassword = lazy(() => import('./pages/admin/ForgotPassword'));
const SessionExpired = lazy(() => import('./pages/admin/SessionExpired'));
const Overview = lazy(() => import('./pages/admin/Overview'));
const AnalyticsPage = lazy(() => import('./pages/admin/Analytics'));
const Bookings = lazy(() => import('./pages/admin/Bookings'));
const BookingDetails = lazy(() => import('./pages/admin/BookingDetails'));
const ArchivedBookings = lazy(() => import('./pages/admin/ArchivedBookings'));
const CalendarConflicts = lazy(() => import('./pages/admin/CalendarConflicts'));
const Notifications = lazy(() => import('./pages/admin/Notifications'));
const ProfileSettings = lazy(() => import('./pages/admin/ProfileSettings'));
const ReviewsModeration = lazy(() => import('./pages/admin/ReviewsModeration'));
const CmsManager = lazy(() => import('./pages/admin/CmsManager'));
const SiteSettings = lazy(() => import('./pages/admin/SiteSettings'));
const AuditLogs = lazy(() => import('./pages/admin/AuditLogs'));
const StaffManagement = lazy(() => import('./pages/admin/StaffManagement'));
const ArtisanQueue = lazy(() => import('./pages/admin/ArtisanQueue'));
const ArtistSchedule = lazy(() => import('./pages/admin/ArtistSchedule'));

function AnalyticsTracker() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    initGA();
  }, []);
  useEffect(() => {
    trackPageView(pathname + search);
  }, [pathname, search]);
  return null;
}

function ViewTransitionObserver() {
  const navigate = useNavigate();

  useEffect(() => {
    if (typeof document === 'undefined' || typeof document.startViewTransition !== 'function') return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;

    const onClick = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const anchor = e.target?.closest?.('a[href]');
      if (!anchor) return;
      if (anchor.target && anchor.target !== '_self') return;
      if (anchor.hasAttribute('download')) return;

      const href = anchor.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;

      let url;
      try {
        url = new URL(href, window.location.origin);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;

      e.preventDefault();
      document.startViewTransition(() => {
        flushSync(() => {
          navigate(url.pathname + url.search + url.hash);
        });
      });
    };

    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [navigate]);

  return null;
}

export default function App() {
  return (
    <ToastProvider>
      <AdminAuthProvider>
        <SiteConfigProvider>
          <BookingProvider>
            <ReviewsProvider>
              <ShortlistProvider>
                <BrowserRouter>
                <AnalyticsTracker />
                <ViewTransitionObserver />
                <Analytics />
                <SpeedInsights />
                <TopProgressBar />
                <ScrollToTop />
                <Suspense fallback={<FullScreenLoader />}>
                  <AppErrorBoundary>
                  <Routes>
                    {/* Public Website */}
                    <Route path="/" element={<Home />} />
                    <Route path="/services" element={<Services />} />
                    <Route path="/services/pre-pleating" element={<ServiceDetail type="pre-pleating" />} />
                    <Route path="/services/bridal-draping" element={<ServiceDetail type="bridal-draping" />} />
                    <Route path="/services/wedding-event-draping" element={<ServiceDetail type="wedding-event-draping" />} />
                    <Route path="/about" element={<About />} />
                    <Route path="/gallery" element={<Gallery />} />
                    <Route path="/gallery/viewer" element={<GalleryViewer />} />
                    <Route path="/offers" element={<Offers />} />
                    <Route path="/contact" element={<Contact />} />
                    <Route path="/enquiry-result" element={<EnquiryResult />} />
                    <Route path="/faq" element={<FAQ />} />
                    <Route path="/booking-help" element={<BookingHelp />} />
                    <Route path="/track-booking" element={<TrackBooking />} />
                    <Route path="/legal/privacy-policy" element={<LegalHub activeDoc="privacy-policy" />} />
                    <Route path="/legal/terms-conditions" element={<LegalHub activeDoc="terms-conditions" />} />
                    <Route path="/legal/cancellation-policy" element={<LegalHub activeDoc="cancellation-policy" />} />
                    <Route path="/privacy-policy" element={<Navigate to="/legal/privacy-policy" replace />} />
                    <Route path="/terms" element={<Navigate to="/legal/terms-conditions" replace />} />
                    <Route path="/maintenance" element={<Maintenance />} />
                    <Route path="/occasions/bridal-muhurtham" element={<OccasionLanding occasionKey="bridal-muhurtham" />} />
                    <Route path="/occasions/reception-styling" element={<OccasionLanding occasionKey="reception-styling" />} />
                    <Route path="/occasions/bridesmaid-group-draping" element={<OccasionLanding occasionKey="bridesmaid-group-draping" />} />
                    <Route path="/guides" element={<GuidesHub />} />
                    <Route path="/guides/:slug" element={<GuideArticle />} />
                    <Route path="/partners" element={<PartnerBrandKit />} />
                    <Route path="/brand" element={<Navigate to="/partners" replace />} />
                    <Route path="/share/:ref" element={<ShareBookingPass />} />

                    {/* Booking Journeys */}
                    <Route path="/booking/pre-pleating/step-1" element={<PrePleatingStep1 />} />
                    <Route path="/booking/pre-pleating/step-2" element={<PrePleatingStep2 />} />
                    <Route path="/booking/pre-pleating/step-3" element={<PrePleatingStep3 />} />
                    <Route path="/booking/pre-pleating/step-4" element={<PrePleatingStep4 />} />
                    <Route path="/booking/draping" element={<Navigate to="/booking/draping/step-1" replace />} />
                    <Route path="/booking/draping/step-1" element={<DrapingStep1 />} />
                    <Route path="/booking/draping/step-2" element={<DrapingStep2 />} />
                    <Route path="/booking/draping/step-3" element={<DrapingStep3 />} />
                    <Route path="/booking/draping/step-4" element={<DrapingStep4 />} />
                    <Route path="/booking/success" element={<BookingSuccess />} />
                    <Route path="/booking/error-recovery" element={<ErrorRecovery />} />

                    {/* Admin Control Center */}
                    <Route path="/admin/login" element={<AdminLogin />} />
                    <Route path="/admin/forgot-password" element={<ForgotPassword />} />
                    <Route path="/admin/session-expired" element={<SessionExpired />} />
                    <Route path="/admin/overview" element={<ProtectedRoute allowedRoles={['owner']}><Overview /></ProtectedRoute>} />
                    <Route path="/admin/analytics" element={<ProtectedRoute allowedRoles={['owner']}><AnalyticsPage /></ProtectedRoute>} />
                    <Route path="/admin/bookings" element={<ProtectedRoute allowedRoles={['owner']}><Bookings /></ProtectedRoute>} />
                    <Route path="/admin/booking-details" element={<ProtectedRoute allowedRoles={['owner']}><BookingDetails /></ProtectedRoute>} />
                    <Route path="/admin/archived-bookings" element={<ProtectedRoute allowedRoles={['owner']}><ArchivedBookings /></ProtectedRoute>} />
                    <Route path="/admin/calendar-conflicts" element={<ProtectedRoute allowedRoles={['owner']}><CalendarConflicts /></ProtectedRoute>} />
                    <Route path="/admin/artisan-queue" element={<ProtectedRoute allowedRoles={['owner', 'studio_artisan']}><ArtisanQueue /></ProtectedRoute>} />
                    <Route path="/admin/artist-schedule" element={<ProtectedRoute allowedRoles={['owner', 'draping_artist']}><ArtistSchedule /></ProtectedRoute>} />
                    <Route path="/admin/notifications" element={<ProtectedRoute allowedRoles={['owner']}><Notifications /></ProtectedRoute>} />
                    <Route path="/admin/reviews" element={<ProtectedRoute allowedRoles={['owner']}><ReviewsModeration /></ProtectedRoute>} />
                    <Route path="/admin/cms" element={<ProtectedRoute allowedRoles={['owner']}><CmsManager /></ProtectedRoute>} />
                    <Route path="/admin/staff" element={<ProtectedRoute allowedRoles={['owner']}><StaffManagement /></ProtectedRoute>} />
                    <Route path="/admin/settings" element={<ProtectedRoute allowedRoles={['owner']}><SiteSettings /></ProtectedRoute>} />
                    <Route path="/admin/audit-logs" element={<ProtectedRoute allowedRoles={['owner']}><AuditLogs /></ProtectedRoute>} />
                    <Route path="/admin/account" element={<ProtectedRoute allowedRoles={['owner', 'draping_artist', 'studio_artisan']}><ProfileSettings /></ProtectedRoute>} />
                    <Route path="/admin/profile-settings" element={<ProtectedRoute allowedRoles={['owner', 'draping_artist', 'studio_artisan']}><ProfileSettings /></ProtectedRoute>} />

                    {/* Retire legacy demo routes cleanly */}
                    <Route path="/admin/booking-update-result" element={<Navigate to="/admin/bookings" replace />} />
                    <Route path="/admin/notification-details" element={<Navigate to="/admin/notifications" replace />} />
                    <Route path="/admin" element={<Navigate to="/admin/overview" replace />} />

                    {/* 404 Wildcard */}
                    <Route path="/404" element={<NotFound />} />
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                  </AppErrorBoundary>
                </Suspense>
              </BrowserRouter>
              </ShortlistProvider>
            </ReviewsProvider>
          </BookingProvider>
        </SiteConfigProvider>
      </AdminAuthProvider>
    </ToastProvider>
  );
}
