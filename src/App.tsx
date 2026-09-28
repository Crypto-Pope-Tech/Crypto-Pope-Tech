import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useNavigate,
} from "react-router-dom";
import { useCallback, useState, lazy, Suspense } from "react";

import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import { LandingPage } from "./pages/LandingPage";
import { ToastContainer, type ToastType } from "@/components/Toast";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { BugReportButton } from "@/components/BugReportButton";
import { ThemeProvider } from "@/hooks/useTheme";
import { usePriceRefresh } from "@/hooks/usePriceRefresh";
import { CurrencyProvider } from "@/hooks/useCurrency";
import { OfflineBanner } from "@/components/OfflineBanner";
import { IOSInstallSheet } from "@/components/IOSInstallSheet";

// Lazy-load secondary pages for code splitting
const OnboardingPage = lazy(() => import("./pages/OnboardingPage").then(m => ({ default: m.OnboardingPage })));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard").then(m => ({ default: m.AdminDashboard })));
const AccountManagementPage = lazy(() => import("./pages/AccountManagementPage").then(m => ({ default: m.AccountManagementPage })));
const TermsPage = lazy(() => import("./pages/TermsPage").then(m => ({ default: m.TermsPage })));
const PrivacyPage = lazy(() => import("./pages/PrivacyPage").then(m => ({ default: m.PrivacyPage })));
const LoginPage = lazy(() => import("./pages/auth/LoginPage").then(m => ({ default: m.LoginPage })));
const SignupPage = lazy(() => import("./pages/auth/SignupPage").then(m => ({ default: m.SignupPage })));
const ForgotPasswordPage = lazy(() => import("./pages/auth/ForgotPasswordPage").then(m => ({ default: m.ForgotPasswordPage })));
const AIAssistantPage = lazy(() => import("./pages/AIAssistantPage").then(m => ({ default: m.AIAssistantPage })));
const WithdrawPage = lazy(() => import("./pages/WithdrawPage").then(m => ({ default: m.WithdrawPage })));
const TransactionHistoryPage = lazy(() => import("./pages/TransactionHistoryPage").then(m => ({ default: m.TransactionHistoryPage })));
const SupportPage = lazy(() => import("./pages/SupportPage").then(m => ({ default: m.SupportPage })));
const DepositPage = lazy(() => import("./pages/DepositPage").then(m => ({ default: m.DepositPage })));
const EarnPage = lazy(() => import("./pages/EarnPage").then(m => ({ default: m.EarnPage })));
const CopyTradingPage = lazy(() => import("./pages/CopyTradingPage").then(m => ({ default: m.CopyTradingPage })));
const TransferPage = lazy(() => import("./pages/TransferPage").then(m => ({ default: m.TransferPage })));
const NotificationsPage = lazy(() => import("./pages/NotificationsPage").then(m => ({ default: m.NotificationsPage })));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));
const PriceAlertsPage = lazy(() => import("./pages/PriceAlertsPage"));
const TradingBotPage = lazy(() => import("./pages/TradingBotPage").then(m => ({ default: m.TradingBotPage })));
const AuthPage = lazy(() => import("./pages/Auth"));
const ReferralPage = lazy(() => import("./pages/ReferralPage").then(m => ({ default: m.ReferralPage })));
const SwapPage = lazy(() => import("./pages/SwapPage").then(m => ({ default: m.SwapPage })));
const KYCPage = lazy(() => import("./pages/KYCPage").then(m => ({ default: m.KYCPage })));

const queryClient = new QueryClient();
const LS_ONBOARDED = "cryptopope_onboarded";

function PageLoader() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  const hasOnboarded = localStorage.getItem(LS_ONBOARDED) === "true";

  if (isLoading) return <PageLoader />;
  if (!hasOnboarded) return <Navigate to="/onboarding" replace />;
  if (!user) return <Navigate to="/auth/login" replace />;

  return <>{children}</>;
}

function RedirectIfAuthenticated({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <PageLoader />;
  if (user) return <Navigate to="/app" replace />;
  return <>{children}</>;
}

function AppIndexRoute({ showToast }: { showToast: (m: string, t?: ToastType) => void }) {
  const navigate = useNavigate();

  const handleNavigateGlobal = useCallback(
    (page: string) => {
      const map: Record<string, string> = {
        assistant: "/app/assistant",
        withdraw: "/app/withdraw",
        deposit: "/app/deposit",
        transactions: "/app/transactions",
        support: "/app/support",
        earn: "/app/earn",
        "copy-trading": "/app/copy-trading",
        transfer: "/app/transfer",
        settings: "/app/settings",
        "price-alerts": "/app/price-alerts",
        notifications: "/app/notifications",
        swap: "/app/swap",
        "trading-bot": "/app/trading-bot",
        referrals: "/app/referrals",
        kyc: "/app/kyc",
        profile: "/app/account",
      };
      navigate(map[page] ?? "/app");
    },
    [navigate]
  );

  return (
    <RequireAuth>
      <Index onNavigateGlobal={handleNavigateGlobal} />
    </RequireAuth>
  );
}

function OnboardingRoute() {
  const navigate = useNavigate();
  return (
    <Suspense fallback={<PageLoader />}>
      <OnboardingPage
        onComplete={() => {
          localStorage.setItem(LS_ONBOARDED, "true");
          navigate("/auth/login", { replace: true });
        }}
      />
    </Suspense>
  );
}

function LoginRoute({ onToast }: { onToast: (m: string, t?: ToastType) => void }) {
  const navigate = useNavigate();
  const handleNavigate = useCallback(
    (page: string) => {
      const map: Record<string, string> = {
        onboarding: "/onboarding",
        signup: "/auth/signup",
        "forgot-password": "/auth/forgot-password",
        login: "/auth/login",
      };
      navigate(map[page] ?? "/auth/login");
    },
    [navigate]
  );

  return (
    <RedirectIfAuthenticated>
      <Suspense fallback={<PageLoader />}>
        <LoginPage onNavigate={handleNavigate} onToast={onToast} />
      </Suspense>
    </RedirectIfAuthenticated>
  );
}

function SignupRoute({ onToast }: { onToast: (m: string, t?: ToastType) => void }) {
  const navigate = useNavigate();
  const handleNavigate = useCallback(
    (page: string) => {
      const map: Record<string, string> = { login: "/auth/login", signup: "/auth/signup" };
      navigate(map[page] ?? "/auth/login");
    },
    [navigate]
  );

  return (
    <RedirectIfAuthenticated>
      <Suspense fallback={<PageLoader />}>
        <SignupPage onNavigate={handleNavigate} onToast={onToast} />
      </Suspense>
    </RedirectIfAuthenticated>
  );
}

function ForgotPasswordRoute() {
  const navigate = useNavigate();
  return (
    <Suspense fallback={<PageLoader />}>
      <ForgotPasswordPage onNavigate={() => navigate("/auth/login", { replace: true })} />
    </Suspense>
  );
}

const App = () => {
  usePriceRefresh(300000);

  const [toasts, setToasts] = useState<Array<{ id: string; message: string; type?: ToastType }>>([]);

  const showToast = useCallback((message: string, type?: ToastType) => {
    const id = Date.now().toString();
    setToasts((prev) => [...prev, { id, message, type }]);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <ThemeProvider>
            <CurrencyProvider>
            <Toaster />
            <Sonner />
            <OfflineBanner />
            <IOSInstallSheet />

            <BrowserRouter>
              <Suspense fallback={<PageLoader />}>
                <Routes>
                  {/* === PUBLIC: Landing page (completely isolated) === */}
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/welcome" element={<LandingPage />} />

                  {/* === PUBLIC: Legal pages === */}
                  <Route path="/terms" element={<TermsPage />} />
                  <Route path="/privacy" element={<PrivacyPage />} />

                  {/* === AUTH: Only accessible via direct link === */}
                  <Route path="/onboarding" element={<OnboardingRoute />} />
                  <Route path="/auth" element={<RedirectIfAuthenticated><Suspense fallback={<PageLoader />}><AuthPage /></Suspense></RedirectIfAuthenticated>} />
                  <Route path="/auth/login" element={<LoginRoute onToast={showToast} />} />
                  <Route path="/auth/signup" element={<SignupRoute onToast={showToast} />} />
                  <Route path="/auth/forgot-password" element={<ForgotPasswordRoute />} />

                  {/* === APP: All behind /app, requires auth === */}
                  <Route path="/app" element={<AppIndexRoute showToast={showToast} />} />
                  <Route path="/app/admin" element={<RequireAuth><AdminDashboard /></RequireAuth>} />
                  <Route path="/app/account" element={<RequireAuth><AccountManagementPage /></RequireAuth>} />
                  <Route path="/app/assistant" element={<RequireAuth><AIAssistantPage /></RequireAuth>} />
                  <Route path="/app/withdraw" element={<RequireAuth><WithdrawPage onToast={showToast} /></RequireAuth>} />
                  <Route path="/app/deposit" element={<RequireAuth><DepositPage onToast={showToast} /></RequireAuth>} />
                  <Route path="/app/transactions" element={<RequireAuth><TransactionHistoryPage /></RequireAuth>} />
                  <Route path="/app/earn" element={<RequireAuth><EarnPage onToast={showToast} /></RequireAuth>} />
                  <Route path="/app/copy-trading" element={<RequireAuth><CopyTradingPage onToast={showToast} /></RequireAuth>} />
                  <Route path="/app/transfer" element={<RequireAuth><TransferPage onToast={showToast} /></RequireAuth>} />
                  <Route path="/app/support" element={<RequireAuth><SupportPage /></RequireAuth>} />
                  <Route path="/app/notifications" element={<RequireAuth><NotificationsPage /></RequireAuth>} />
                  <Route path="/app/settings" element={<RequireAuth><SettingsPage /></RequireAuth>} />
                  <Route path="/app/price-alerts" element={<RequireAuth><PriceAlertsPage /></RequireAuth>} />
                  <Route path="/app/trading-bot" element={<RequireAuth><TradingBotPage onToast={showToast} /></RequireAuth>} />
                  <Route path="/app/referrals" element={<RequireAuth><ReferralPage /></RequireAuth>} />
                  <Route path="/app/swap" element={<RequireAuth><SwapPage onToast={showToast} /></RequireAuth>} />
                  <Route path="/app/kyc" element={<RequireAuth><KYCPage /></RequireAuth>} />

                  {/* Legacy redirects */}
                  <Route path="/admin" element={<Navigate to="/app/admin" replace />} />
                  <Route path="/assistant" element={<Navigate to="/app/assistant" replace />} />
                  <Route path="/withdraw" element={<Navigate to="/app/withdraw" replace />} />
                  <Route path="/deposit" element={<Navigate to="/app/deposit" replace />} />
                  <Route path="/transactions" element={<Navigate to="/app/transactions" replace />} />
                  <Route path="/earn" element={<Navigate to="/app/earn" replace />} />
                  <Route path="/copy-trading" element={<Navigate to="/app/copy-trading" replace />} />
                  <Route path="/transfer" element={<Navigate to="/app/transfer" replace />} />
                  <Route path="/support" element={<Navigate to="/app/support" replace />} />
                  <Route path="/notifications" element={<Navigate to="/app/notifications" replace />} />
                  <Route path="/settings" element={<Navigate to="/app/settings" replace />} />
                  <Route path="/price-alerts" element={<Navigate to="/app/price-alerts" replace />} />
                  <Route path="/trading-bot" element={<Navigate to="/app/trading-bot" replace />} />
                  <Route path="/account" element={<Navigate to="/app/account" replace />} />

                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </BrowserRouter>

            <BugReportButton />
            <ToastContainer toasts={toasts} onDismiss={dismissToast} />
            </CurrencyProvider>
          </ThemeProvider>
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
