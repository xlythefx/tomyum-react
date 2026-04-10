import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, ArrowLeft, RefreshCw, CheckCircle, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AuthLayout } from '@/components/layouts/AuthLayout';
import { authAPI } from '@/lib/api';

export default function VerifyEmail() {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [timeLeft, setTimeLeft] = useState(0);
  const [hasAutoSent, setHasAutoSent] = useState(false);

  const sendVerificationCode = useCallback(async (targetEmail?: string) => {
    const emailToUse = targetEmail || email;
    if (!emailToUse) return;
    
    setIsResending(true);
    setError('');
    setSuccess('');

    try {
      const response = await authAPI.sendVerificationCode(emailToUse);
      
      if (response.success) {
        setSuccess('Verification code sent to your email');
        setTimeLeft(60); // 60 seconds cooldown
      } else {
        setError(response.message || 'Failed to send verification code');
      }
    } catch (error: any) {
      // Only log error if it's not a 400 or 429 (expected errors)
      if (error.response?.status !== 400 && error.response?.status !== 429) {
        console.error('Send verification code error:', error);
      }
      
      if (error.response?.data?.message) {
        setError(error.response.data.message);
      } else if (error.response?.status === 400) {
        setError('Email is already verified or invalid');
      } else if (error.response?.status === 429) {
        setError('Too many requests. Please wait before trying again.');
      } else {
        setError('Network error. Please try again.');
      }
    } finally {
      setIsResending(false);
    }
  }, []);

  useEffect(() => {
    // Get email from navigation state
    if (location.state?.email) {
      setEmail(location.state.email);
      // If coming from login, auto-send verification code (only once)
      if (location.state.message && !hasAutoSent) {
        setSuccess(location.state.message);
        setHasAutoSent(true);
        // Auto-send verification code when coming from login
        sendVerificationCode(location.state.email);
      }
    } else {
      // If no email in state, redirect to register
      navigate('/register');
    }
  }, [location.state, navigate, sendVerificationCode, hasAutoSent]);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (timeLeft > 0) {
      timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [timeLeft]);

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!code || code.length !== 6) {
      setError('Please enter a valid 6-digit code');
      return;
    }

    setIsLoading(true);

    try {
      const response = await authAPI.verifyCode(email, code);
      
      if (response.success) {
        setSuccess('Email verified successfully!');
        // Redirect to login after successful verification
        setTimeout(() => {
          navigate('/login', {
            state: {
              message: 'Email verified successfully! Please log in with your credentials.'
            }
          });
        }, 2000);
      } else {
        setError(response.message || 'Verification failed');
      }
    } catch (error: any) {
      console.error('Verification error:', error);
      if (error.response?.data?.message) {
        setError(error.response.data.message);
      } else if (error.response?.status === 429) {
        setError('Too many verification attempts. Please wait before trying again.');
      } else {
        setError('Network error. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleBack = () => {
    navigate('/register');
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <AuthLayout>
      <div className="w-full max-w-md mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card/30 backdrop-blur-lg rounded-2xl p-8 shadow-2xl border border-border/50"
        >
          <button
            onClick={handleBack}
            className="mb-6 p-2 rounded-lg hover:bg-accent/20 transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <div className="text-center mb-8">
            <motion.div 
              className="inline-flex items-center justify-center w-16 h-16 bg-primary/10 rounded-2xl mb-4"
              animate={{
                scale: [1, 1.1, 1],
              }}
              transition={{
                duration: 2,
                ease: "easeInOut",
                repeat: Infinity,
                repeatType: "loop"
              }}
            >
              <Mail className="h-8 w-8 text-primary" />
            </motion.div>
            <h2 className="text-2xl font-bold">Verify Your Email</h2>
            <p className="text-sm text-muted-foreground mt-2">
              {location.state?.message ? 
                'We\'re sending a verification code to your email' : 
                'We\'ve sent a 6-digit verification code to'
              }
            </p>
            <p className="text-sm font-medium text-primary mt-1">
              {email}
            </p>
            {location.state?.message && (
              <p className="text-xs text-muted-foreground mt-2">
                Please check your email for the verification code
              </p>
            )}
          </div>

          <form onSubmit={handleVerifyCode} className="space-y-4">
            <div>
              <Input
                type="text"
                placeholder="Enter 6-digit code"
                value={code}
                onChange={(e) => {
                  const value = e.target.value.replace(/\D/g, '').slice(0, 6);
                  setCode(value);
                }}
                className="h-12 text-center text-lg tracking-widest bg-surface border-border text-foreground placeholder:text-muted-foreground"
                autoFocus
                maxLength={6}
              />
            </div>

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-2 text-destructive text-sm"
              >
                <AlertCircle className="h-4 w-4" />
                {error}
              </motion.div>
            )}

            {success && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-2 text-green-500 text-sm"
              >
                <CheckCircle className="h-4 w-4" />
                {success}
              </motion.div>
            )}

            <Button 
              type="submit" 
              className="w-full bg-warning hover:bg-warning/90 text-warning-foreground" 
              size="lg"
              disabled={isLoading || code.length !== 6}
            >
              {isLoading ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Verifying...
                </>
              ) : (
                'Verify Email'
              )}
            </Button>

            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-2">
                Didn't receive the code?
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={() => sendVerificationCode()}
                disabled={isResending || timeLeft > 0}
                className="w-full"
              >
                {isResending ? (
                  <>
                    <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                    Sending...
                  </>
                ) : timeLeft > 0 ? (
                  `Resend in ${formatTime(timeLeft)}`
                ) : (
                  'Resend Code'
                )}
              </Button>
            </div>
          </form>

          <div className="mt-6 text-center">
            <p className="text-xs text-muted-foreground">
              The verification code will expire in 15 minutes
            </p>
          </div>
        </motion.div>
      </div>
    </AuthLayout>
  );
}