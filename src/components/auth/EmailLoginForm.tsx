import { useState } from 'react';
import { Eye, EyeOff, Mail, Lock, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { authAPI } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { useNavigate } from 'react-router-dom';
import { FeedbackModal, type FeedbackModalVariant } from '@/components/ui/feedback-modal';
import { getDevLoginPrefill } from '@/lib/devLoginPrefill';

type FeedbackState = {
  variant: FeedbackModalVariant;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
} | null;

const loginPrefill = getDevLoginPrefill();

export const EmailLoginForm = () => {
  const [email, setEmail] = useState(loginPrefill.email);
  const [password, setPassword] = useState(loginPrefill.password);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState>(null);

  const setAuth = useAuthStore((state) => state.setAuth);
  const navigate = useNavigate();

  const openFeedback = (next: NonNullable<FeedbackState>) => {
    setFeedback(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsLoading(true);

    try {
      const response = await authAPI.login(email, password);

      if (response.success) {
        setAuth(response.token, response.user);
        const needsPin = Boolean(response.user?.wallet_pin_set);
        openFeedback({
          variant: 'success',
          title: 'Welcome back!',
          description: needsPin
            ? `You're signed in as ${response.user.name}. Enter your wallet PIN next.`
            : `You're signed in as ${response.user.name}. We'll take you to your wallet next.`,
          actionLabel: needsPin ? 'Continue' : 'Go to dashboard',
          onAction: () =>
            navigate(needsPin ? '/enter-pin' : '/dashboard', needsPin ? { state: { from: '/dashboard' } } : undefined),
        });
      } else {
        openFeedback({
          variant: 'error',
          title: "We couldn't sign you in",
          description: response.message || 'Please check your email and password and try again.',
          actionLabel: 'Try again',
        });
      }
    } catch (error: unknown) {
      const err = error as { response?: { status?: number; data?: { message?: string; errors?: Record<string, string[] | string> } } };

      if (
        err.response?.status === 403 &&
        err.response?.data?.message === 'Please verify your email before logging in'
      ) {
        openFeedback({
          variant: 'error',
          title: 'Verify your email first',
          description:
            'We sent a verification link to your inbox. Please verify your email, then sign in again.',
          actionLabel: 'Continue to verification',
          onAction: () =>
            navigate('/verify-email', {
              state: {
                email,
                message: 'Please verify your email before logging in.',
              },
            }),
        });
        return;
      }

      if (err.response?.status === 403 && err.response?.data?.message === 'Account is suspended') {
        openFeedback({
          variant: 'error',
          title: 'Account suspended',
          description: 'Your account is suspended. Please contact support if you need help.',
          actionLabel: 'Close',
        });
        return;
      }

      if (err.response?.status === 401) {
        openFeedback({
          variant: 'error',
          title: "We couldn't sign you in",
          description: err.response?.data?.message || 'Invalid email or password. Please try again.',
          actionLabel: 'Try again',
        });
        return;
      }

      if (err.response?.status === 422 && err.response?.data?.errors) {
        const errors = err.response.data.errors;
        const firstError = Object.values(errors)[0];
        const errorMessage = Array.isArray(firstError) ? firstError[0] : String(firstError);
        openFeedback({
          variant: 'error',
          title: 'Check your details',
          description: errorMessage,
          actionLabel: 'OK',
        });
        return;
      }

      console.error('Login error:', error);
      openFeedback({
        variant: 'error',
        title: 'Connection problem',
        description:
          "We couldn't reach the server. Check your connection and that the API is running, then try again.",
        actionLabel: 'OK',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label htmlFor="email" className="block text-sm font-medium mb-2">
            Email Address
          </label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-surface border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand/50 focus:border-brand transition-all"
              placeholder="you@example.com"
            />
          </div>
        </div>

        <div>
          <label htmlFor="password" className="block text-sm font-medium mb-2">
            Password
          </label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full pl-10 pr-12 py-3 bg-surface border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand/50 focus:border-brand transition-all"
              placeholder="••••••••"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text transition-colors"
            >
              {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>
        </div>

        <div className="flex justify-center">
          <button
            type="submit"
            disabled={isLoading}
            className="w-full max-w-sm py-3 px-4 bg-accent hover:bg-accent-hover text-surface font-semibold rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 relative overflow-hidden group"
          >
            <span className="relative z-10 flex items-center justify-center gap-2">
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Signing in...
                </>
              ) : (
                'Sign In'
              )}
            </span>
          </button>
        </div>
      </form>

      {feedback ? (
        <FeedbackModal
          open
          onOpenChange={(open) => {
            if (!open) setFeedback(null);
          }}
          variant={feedback.variant}
          title={feedback.title}
          description={feedback.description}
          actionLabel={feedback.actionLabel}
          onAction={feedback.onAction}
        />
      ) : null}
    </>
  );
};
