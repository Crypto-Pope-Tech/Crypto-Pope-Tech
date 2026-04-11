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
  useLocation,
} from "react-router-dom";
import { useCallback, useState, lazy, Suspense } from "react";
import { AnimatePresence, motion } from "framer-motion";

import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import { LandingPage } from "./pages/LandingPage";
import { ToastContainer, type ToastType } from "@/components/Toast";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { BugReportButton } from "@/components/BugReportButton";
import { ThemeProvider } from "@/hooks/useTheme";
import { usePriceRefresh } from "@/hooks/usePriceRefresh";
import { CurrencyProvider } from "@/hooks/useCurrency";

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

const queryClient = new QueryClient();
const LS_ONBOARDED = "cryptopope_onboarded";

function PageLoader() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <svg className="w-6 h-6 animate-spin text-primary" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" strokeDasharray="60" strokeLinecap="round">
            <animateTransform attributeName="transform" type="rotate" from="0 12 12" to="360 12 12" dur="1s" repeatCount="indefinite"/>
          </circle>
        </svg>
      </div>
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

            <BrowserRouter>
              <AnimatedRoutes showToast={showToast} />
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
