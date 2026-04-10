import React, { useEffect, useState } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from "react-router-dom";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { useAuthStore } from "@/store/authStore";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import VerifyEmail from "./pages/VerifyEmail";
import Dashboard from "./pages/Dashboard";
import Deposit from "./pages/Deposit";
import DepositSandbox from "./pages/DepositSandbox";
import Withdraw from "./pages/Withdraw";
import WithdrawConfirm from "./pages/WithdrawConfirm";
import Bank from "./pages/Bank";
import Profile from "./pages/Profile";
import NotFound from "./pages/NotFound";
import AdminLogin from "./pages/admin/AdminLogin";
import AdminDashboard from "./pages/admin/AdminDashboard";
import Transactions from "./pages/admin/Transactions";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminSettings from "./pages/admin/AdminSettings";
import ApiUsage from "./pages/admin/ApiUsage";
import AdminManagement from "./pages/admin/AdminManagement";
import Sandbox5xTest from "./pages/admin/Sandbox5xTest";
import LedgerEntries from "./pages/LedgerEntries";
import Maintenance from "./pages/Maintenance";
import WithdrawalsSuspended from "./pages/WithdrawalsSuspended";
import ScanToPay from "./pages/ScanToPay";
import ScanToPayConfirm from "./pages/ScanToPayConfirm";
import EnterPin from "./pages/EnterPin";
import { WalletPinGate } from "@/components/guards/WalletPinGate";
import { MaintenanceGuard } from "@/components/guards/MaintenanceGuard";
import { WithdrawAccessGuard } from "@/components/guards/WithdrawAccessGuard";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

// Global Admin Access Component
const AdminAccessListener = () => {
  const navigate = useNavigate();
  const [typedKeys, setTypedKeys] = useState('');

  useEffect(() => {
    const handleKeyPress = (event: KeyboardEvent) => {
      // Only listen to letter keys
      if (event.key.length === 1 && /[a-zA-Z]/.test(event.key)) {
        const newTypedKeys = (typedKeys + event.key.toLowerCase()).slice(-9); // Keep last 9 characters
        setTypedKeys(newTypedKeys);
        
        // Check if "sudoadmin" is typed
        if (newTypedKeys === 'sudoadmin') {
          navigate('/admin/login');
          setTypedKeys(''); // Reset after navigation
        }
      }
    };

    // Add event listener
    document.addEventListener('keydown', handleKeyPress);

    // Cleanup
    return () => {
      document.removeEventListener('keydown', handleKeyPress);
    };
  }, [typedKeys, navigate]);

  return null; // This component doesn't render anything
};

// Error Boundary Component
interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('App Error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="text-center p-8">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">
              Something went wrong
            </h1>
            <p className="text-gray-600 mb-4">
              The app encountered an error. Please refresh the page.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Refresh Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// App Initialization Component
interface AppInitializerProps {
  children: React.ReactNode;
}

const AppInitializer = ({ children }: AppInitializerProps) => {
  const [isInitialized, setIsInitialized] = useState(false);
  const { token, user, isAuthenticated } = useAuthStore();

  useEffect(() => {
    const initApp = async () => {
      try {
        // Check if auth data exists in localStorage
        const authData = localStorage.getItem('auth-storage');
        if (authData) {
          const parsed = JSON.parse(authData);
          if (parsed.state?.token && parsed.state?.user) {
            // Auth data exists, app is ready
            setIsInitialized(true);
            return;
          }
        }
        
        // No auth data, app is ready
        setIsInitialized(true);
      } catch (error) {
        console.error('App initialization error:', error);
        setIsInitialized(true); // Continue anyway
      }
    };

    initApp();
  }, []);

  if (!isInitialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading TomYam Wallet...</p>
        </div>
      </div>
    );
  }

  return children;
};

const App = () => {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <ThemeProvider>
          <AdminAccessListener />
          <AppInitializer>
            <MaintenanceGuard>
            <WalletPinGate>
            <Routes>
              <Route path="/" element={<Navigate to="/login" replace />} />
              <Route path="/maintenance" element={<Maintenance />} />
              <Route path="/withdrawals-suspended" element={<WithdrawalsSuspended />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/verify-email" element={<VerifyEmail />} />
              <Route path="/enter-pin" element={<EnterPin />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/swap" element={<Navigate to="/dashboard" replace />} />
              <Route path="/deposit" element={<Deposit />} />
              <Route
                path="/deposit/sandbox"
                element={
                  import.meta.env.VITE_ENABLE_DEPOSIT_SANDBOX === 'true' ? (
                    <DepositSandbox />
                  ) : (
                    <Navigate to="/deposit" replace />
                  )
                }
              />
              <Route
                path="/withdraw"
                element={
                  <WithdrawAccessGuard>
                    <Withdraw />
                  </WithdrawAccessGuard>
                }
              />
              <Route
                path="/withdraw/confirm"
                element={
                  <WithdrawAccessGuard>
                    <WithdrawConfirm />
                  </WithdrawAccessGuard>
                }
              />
              <Route path="/bank" element={<Bank />} />
              <Route path="/staking" element={<Navigate to="/dashboard" replace />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/ledger-entries" element={<LedgerEntries />} />
              <Route
                path="/scan-to-pay"
                element={
                  <WithdrawAccessGuard>
                    <ScanToPay />
                  </WithdrawAccessGuard>
                }
              />
              <Route
                path="/scan-to-pay/confirm"
                element={
                  <WithdrawAccessGuard>
                    <ScanToPayConfirm />
                  </WithdrawAccessGuard>
                }
              />
              <Route path="/admin/login" element={<AdminLogin />} />
              <Route path="/admin/dashboard" element={<AdminDashboard />} />
              <Route path="/admin/transactions" element={<Transactions />} />
              <Route path="/admin/users" element={<AdminUsers />} />
              <Route path="/admin/settings" element={<AdminSettings />} />
              <Route path="/admin/management" element={<AdminManagement />} />
              <Route path="/admin/api-usage" element={<ApiUsage />} />
              <Route path="/admin/sandbox5x" element={<Sandbox5xTest />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
            </WalletPinGate>
            </MaintenanceGuard>
            <Toaster />
            <Sonner />
          </AppInitializer>
          </ThemeProvider>
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  );
};

export default App;
