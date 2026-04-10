import { useEffect, useState } from 'react';
import { useAuthStore } from '@/store/authStore';
import { useNavigate } from 'react-router-dom';
import { authAPI } from '@/lib/api';
import { FeedbackModal, type FeedbackModalVariant } from '@/components/ui/feedback-modal';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: { client_id: string; callback: (r: { credential: string }) => void }) => void;
          renderButton: (el: HTMLElement | null, opts: Record<string, string>) => void;
        };
      };
    };
  }
}

type FeedbackState = {
  variant: FeedbackModalVariant;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
} | null;

export const GoogleSignInButton = () => {
  const setAuth = useAuthStore((state) => state.setAuth);
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState>(null);

  useEffect(() => {
    const initializeGoogleSignIn = () => {
      const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

      if (!clientId) {
        console.warn('Google Client ID not configured');
        return;
      }

      if (window.google?.accounts?.id) {
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: handleCredentialResponse,
        });

        window.google.accounts.id.renderButton(
          document.getElementById('google-signin-button'),
          {
            theme: 'outline',
            size: 'large',
            text: 'continue_with',
            shape: 'rectangular',
          }
        );
      }
    };

    const handleCredentialResponse = async (response: { credential: string }) => {
      setIsLoading(true);

      try {
        const result = await authAPI.googleSignIn(response.credential);

        if (result.success) {
          setAuth(result.token, result.user);
          const needsPin = Boolean(result.user?.wallet_pin_set);
          setFeedback({
            variant: 'success',
            title: 'Welcome to TomYum!',
            description: needsPin
              ? `You're signed in with Google as ${result.user.name}. Enter your wallet PIN next.`
              : `You're signed in with Google as ${result.user.name}. We'll open your wallet next.`,
            actionLabel: needsPin ? 'Continue' : 'Go to dashboard',
            onAction: () =>
              navigate(needsPin ? '/enter-pin' : '/dashboard', needsPin ? { state: { from: '/dashboard' } } : undefined),
          });
        } else {
          setFeedback({
            variant: 'error',
            title: 'Google sign-in failed',
            description: result.message || 'Unable to sign in with Google. Please try again.',
            actionLabel: 'Close',
          });
        }
      } catch (error: unknown) {
        console.error('Google sign-in error:', error);
        const err = error as { response?: { status?: number } };

        if (err.response?.status === 401) {
          setFeedback({
            variant: 'error',
            title: 'Google sign-in failed',
            description: 'Your Google session was invalid. Please try signing in again.',
            actionLabel: 'Close',
          });
        } else if (err.response?.status === 403) {
          setFeedback({
            variant: 'error',
            title: 'Account suspended',
            description: 'Your account has been suspended. Please contact support.',
            actionLabel: 'Close',
          });
        } else {
          setFeedback({
            variant: 'error',
            title: 'Google sign-in failed',
            description: 'Something went wrong. Please try again in a moment.',
            actionLabel: 'Close',
          });
        }
      } finally {
        setIsLoading(false);
      }
    };

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initializeGoogleSignIn;
    script.onerror = () => {
      console.warn('Google Sign-In script failed to load');
    };
    document.body.appendChild(script);

    return () => {
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
    };
  }, [navigate, setAuth]);

  return (
    <div className="w-full">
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

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center text-sm">
          <span className="px-4 bg-surface/90 backdrop-blur-xl text-text-muted">Or continue with</span>
        </div>
      </div>

      <div className="mt-6 flex justify-center">
        <div
          id="google-signin-button"
          className="w-full max-w-sm [&>div]:!w-full [&>div>div]:!w-full [&>div>div]:!rounded-xl [&>div>div]:!shadow-sm [&>div>div]:!transition-all [&>div>div]:!duration-200 [&>div>div]:!hover:shadow-md [&>div>div]:!border-gray-300"
        />
      </div>
    </div>
  );
};
