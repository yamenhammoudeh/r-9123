import React, { useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { CurrencyProvider } from "./contexts/CurrencyContext";
import { setupNotificationListeners, requestPermissions } from "./lib/notifications";
import { useNotificationToast } from "./hooks/useNotificationToast";
import { LocationConsentDialog } from "./components/LocationConsentDialog";
import { LoginPromptDialog } from "./components/LoginPromptDialog";
import PrivacyPage from "./pages/PrivacyPage";
import TermsPage from "./pages/TermsPage";
import MobileLayout from "./components/MobileLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import UnauthenticatedRoute from "./components/UnauthenticatedRoute";
import Home from "./pages/Home";
import SearchPage from "./pages/SearchPage";
import HowItWorksPage from "./pages/HowItWorksPage";
import SwipePage from "./pages/SwipePage";
import HomePage from "./pages/HomePage";
import LikedPage from "./pages/LikedPage";
import AddListingPage from "./pages/AddListingPage";
import SchoolPage from "./pages/SchoolPage";
import SchoolHubPage from "./pages/SchoolHubPage";
import SwapDayPage from "./pages/SwapDayPage";
import JoinSwapDayPage from "./pages/JoinSwapDayPage";
import EditListingPage from "./pages/EditListingPage";
import MessagesPage from "./pages/MessagesPage";
import ProfilePage from "./pages/ProfilePage";
import AuthPage from "./pages/AuthPage";
import ListingDetailPage from "./pages/ListingDetailPage";
import ListingSuccessPage from "./pages/ListingSuccessPage";
import MapPage from "./pages/MapPage";
import ChatPage from "./pages/ChatPage";
import MyListingsPage from "./pages/MyListingsPage";
import FavoritesPage from "./pages/FavoritesPage";
import NotificationsPage from "./pages/NotificationsPage";
import SettingsPage from "./pages/SettingsPage";
import SettingsMenuPage from "./pages/SettingsMenuPage";
import OffersPage from "./pages/OffersPage";
import OfferDetailPage from "./pages/OfferDetailPage";
import ArrangeMeetingPage from "./pages/ArrangeMeetingPage";
import ParentDashboardPage from "./pages/ParentDashboardPage";
import LinkParentPage from "./pages/LinkParentPage";
import ScanChildQRPage from "./pages/ScanChildQRPage";
import PublicProfilePage from "./pages/PublicProfilePage";
import OnboardingPage from "./pages/OnboardingPage";
import GoogleCallbackPage from "./pages/GoogleCallbackPage";
import SocialCallbackPage from "./pages/SocialCallbackPage";
import AuthCallbackPage from "./pages/AuthCallbackPage";
import AdminDashboard from "./pages/admin/AdminDashboard";
import UserManagement from "./pages/admin/UserManagement";
import ListingManagement from "./pages/admin/ListingManagement";
import CategoryManagement from "./pages/admin/CategoryManagement";
import CurrencySettings from "./pages/admin/CurrencySettings";
import PaymentSettings from "./pages/admin/PaymentSettings";
import PageManagement from "./pages/admin/PageManagement";
import FAQManagement from "./pages/admin/FAQManagement";
import SupportManagement from "./pages/admin/SupportManagement";
import AppearanceSettings from "./pages/admin/AppearanceSettings";
import EmailSettings from "./pages/admin/EmailSettings";
import AISettings from "./pages/admin/AISettings";
import PromptTemplates from "./pages/admin/PromptTemplates";
import LanguageManagement from "./pages/admin/LanguageManagement";
import BackupManagement from "./pages/admin/BackupManagement";
import AuthenticationSettings from "./pages/admin/AuthenticationSettings";
import OnboardingManagement from "./pages/admin/OnboardingManagement";
import SMSSettings from "./pages/admin/SMSSettings";
import CoinsPurchase from "./pages/CoinsPurchase";
import FAQPage from "./pages/FAQPage";
import SupportPage from "./pages/SupportPage";
import CMSPage from "./pages/CMSPage";
import FriendsPage from "./pages/FriendsPage";
import WelcomePage from "./pages/WelcomePage";
import VippsSettings from "./pages/admin/VippsSettings";
import WelcomePageSettings from "./pages/admin/WelcomePageSettings";
import NotificationManagement from "./pages/admin/NotificationManagement";
import AdminLayout from "./components/admin/AdminLayout";
import ProtectedAdminRoute from "./components/admin/ProtectedAdminRoute";
import "./i18n";

const queryClient = new QueryClient();

// Component to scroll to top on route change
const ScrollToTop = () => {
  const location = useLocation();
  
  useEffect(() => {
    window.scrollTo(0, 0);
    document.body.classList.toggle("mobile-app", !location.pathname.startsWith("/admin"));
    document.body.dataset.appRoute = location.pathname;
  }, [location.pathname]);
  
  return null;
};

// Component to set up notifications
const NotificationSetup = () => {
  const navigate = useNavigate();

  useEffect(() => {
    // Request permissions on app start
    requestPermissions();

    // Setup notification listeners
    setupNotificationListeners(navigate);
  }, [navigate]);

  // In-app realtime toast pop-ups (works in WebView, no native push needed)
  useNotificationToast();

  return null;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <CurrencyProvider>
        <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <LocationConsentDialog />
          <LoginPromptDialog />
          <ScrollToTop />
          <NotificationSetup />
          <Routes>
          <Route path="/welcome" element={<WelcomePage />} />
          <Route path="/personvern" element={<PrivacyPage />} />
          <Route path="/vilkar" element={<TermsPage />} />
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route path="/auth-callback" element={<AuthCallbackPage />} />
          <Route path="/auth/google/callback" element={<GoogleCallbackPage />} />
          <Route path="/auth/:provider/callback" element={<SocialCallbackPage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/listing/:id" element={<ListingDetailPage />} />
            <Route path="/listing/:id/edit" element={<ProtectedRoute><EditListingPage /></ProtectedRoute>} />
            <Route path="/listing-success/:listingId" element={<ProtectedRoute><ListingSuccessPage /></ProtectedRoute>} />
            <Route path="/map" element={<MapPage />} />
            <Route path="/user/:userId" element={<PublicProfilePage />} />
            <Route path="/messages/:conversationId" element={<ProtectedRoute><ChatPage /></ProtectedRoute>} />
            <Route path="/buy-coins" element={<ProtectedRoute><CoinsPurchase /></ProtectedRoute>} />
            <Route path="/faq" element={<Navigate to="/hjelp" replace />} />
            <Route path="/support" element={<SupportPage />} />
            <Route path="/page/:slug" element={<CMSPage />} />
            
            <Route path="/" element={<MobileLayout />}>
              <Route index element={<HomePage />} />
              <Route path="/sveip" element={<SwipePage />} />
              <Route path="/utforsk" element={<SearchPage />} />
              <Route path="/likte" element={<LikedPage />} />
              <Route path="/hjelp" element={<HowItWorksPage />} />
            </Route>

            <Route element={<ProtectedRoute><MobileLayout /></ProtectedRoute>}>
              <Route path="/add" element={<AddListingPage />} />
              <Route path="/messages" element={<MessagesPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/my-listings" element={<MyListingsPage />} />
              <Route path="/my-toys" element={<MyListingsPage />} />
              <Route path="/profile/listings" element={<MyListingsPage />} />
              <Route path="/favorites" element={<FavoritesPage />} />
              <Route path="/profile/favorites" element={<FavoritesPage />} />
              <Route path="/innstillinger" element={<SettingsMenuPage />} />
              <Route path="/innstillinger/skole" element={<SchoolPage />} />
              <Route path="/skole" element={<SchoolHubPage />} />
              <Route path="/byttedag" element={<JoinSwapDayPage />} />
              <Route path="/byttedag/:code" element={<SwapDayPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/profile/settings" element={<SettingsPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/offers" element={<OffersPage />} />
              <Route path="/offers/:offerId" element={<OfferDetailPage />} />
              <Route path="/arrange-meeting/:offerId" element={<ArrangeMeetingPage />} />
          <Route path="/parent-dashboard" element={<ParentDashboardPage />} />
          <Route path="/link-parent" element={<LinkParentPage />} />
          <Route path="/scan-child-qr" element={<ScanChildQRPage />} />
          <Route path="/friends" element={<FriendsPage />} />
            </Route>

            {/* Admin Routes */}
            <Route path="/admin/*" element={<ProtectedAdminRoute><AdminLayout><Routes>
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="users" element={<UserManagement />} />
              <Route path="listings" element={<ListingManagement />} />
              <Route path="categories" element={<CategoryManagement />} />
              <Route path="notifications" element={<NotificationManagement />} />
              <Route path="currencies" element={<CurrencySettings />} />
              <Route path="payments" element={<PaymentSettings />} />
              <Route path="cms/pages" element={<PageManagement />} />
              <Route path="cms/faq" element={<FAQManagement />} />
              <Route path="support" element={<SupportManagement />} />
              <Route path="settings/authentication" element={<AuthenticationSettings />} />
              <Route path="vipps-settings" element={<VippsSettings />} />
              <Route path="settings/appearance" element={<AppearanceSettings />} />
              <Route path="settings/welcome" element={<WelcomePageSettings />} />
              <Route path="settings/email" element={<EmailSettings />} />
              <Route path="settings/sms" element={<SMSSettings />} />
              <Route path="settings/ai" element={<AISettings />} />
              <Route path="settings/prompts" element={<PromptTemplates />} />
              <Route path="settings/languages" element={<LanguageManagement />} />
              <Route path="backup" element={<BackupManagement />} />
              <Route path="onboarding" element={<OnboardingManagement />} />
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
            </Routes></AdminLayout></ProtectedAdminRoute>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
      </CurrencyProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;