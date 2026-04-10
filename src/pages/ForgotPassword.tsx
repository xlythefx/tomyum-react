import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, ArrowLeft, Lock, KeyRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { AuthLayout } from '@/components/layouts/AuthLayout';
import { toast } from '@/hooks/use-toast';
import { authAPI } from '@/lib/api';

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep] = useState<'email' | 'code' | 'reset'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [resendTimer, setResendTimer] = useState(0);
  const [canResend, setCanResend] = useState(false);

  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setInterval(() => {
        setResendTimer((prev) => {
          if (prev <= 1) {
            setCanResend(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [resendTimer]);

  const handleSendCode = async () => {
    if (!email) {
      setError('Please enter your email');
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError('Please enter a valid email address');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const response = await authAPI.forgotPassword(email);
      
      if (response.success) {
        localStorage.setItem('resetEmail', email);
        setStep('code');
        setResendTimer(60);
        setCanResend(false);
        
        toast({
          title: "Code sent!",
          description: `A verification code has been sent to ${email}`,
        });
      } else {
        setError(response.message || 'Failed to send reset code');
      }
    } catch (error: any) {
      console.error('Forgot password error:', error);
      
      if (error.response?.data?.message) {
        setError(error.response.data.message);
      } else if (error.response?.status === 404) {
        setError('Email not found');
      } else {
        setError('Failed to send reset code. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyCode = async () => {
    if (code.length !== 6) {
      setError('Please enter all 6 digits');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const response = await authAPI.verifyResetCode(email, code);
      
      if (response.success) {
        setStep('reset');
        setError('');
      } else {
        setError(response.message || 'Invalid verification code');
      }
    } catch (error: any) {
      console.error('Verify code error:', error);
      
      if (error.response?.data?.message) {
        setError(error.response.data.message);
      } else if (error.response?.status === 400) {
        setError('Invalid or expired verification code');
      } else {
        setError('Failed to verify code. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!newPassword || !confirmPassword) {
      setError('Please fill in all fields');
      return;
    }

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const response = await authAPI.resetPassword(email, code, newPassword, confirmPassword);
      
      if (response.success) {
        localStorage.removeItem('resetEmail');
        
        toast({
          title: "Password reset successful!",
          description: "You can now login with your new password.",
        });
        
        navigate('/login');
      } else {
        setError(response.message || 'Failed to reset password');
      }
    } catch (error: any) {
      console.error('Reset password error:', error);
      
      if (error.response?.data?.message) {
        setError(error.response.data.message);
      } else if (error.response?.status === 400) {
        setError('Invalid or expired verification code');
      } else {
        setError('Failed to reset password. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (!canResend) return;
    
    setCanResend(false);
    setResendTimer(60);
    setError('');
    
    try {
      const response = await authAPI.forgotPassword(email);
      
      if (response.success) {
        toast({
          title: "Code resent",
          description: "A new verification code has been sent to your email.",
        });
      } else {
        setError(response.message || 'Failed to resend code');
        setCanResend(true);
        setResendTimer(0);
      }
    } catch (error: any) {
      console.error('Resend code error:', error);
      setError('Failed to resend code. Please try again.');
      setCanResend(true);
      setResendTimer(0);
    }
  };

  const handleBack = () => {
    if (step === 'code') {
      setStep('email');
      setCode('');
    } else if (step === 'reset') {
      setStep('code');
      setNewPassword('');
      setConfirmPassword('');
    } else {
      navigate('/login');
    }
    setError('');
  };

  return (
    <AuthLayout>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md mx-auto"
      >
        <div className="bg-card/30 backdrop-blur-lg rounded-2xl p-8 shadow-2xl border border-border/50">
          <button
            onClick={handleBack}
            className="mb-6 p-2 rounded-lg hover:bg-accent/20 transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          {/* Email Step */}
          {step === 'email' && (
            <>
              <div className="text-center mb-8">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-primary/10 rounded-2xl mb-4">
                  <KeyRound className="h-8 w-8 text-primary" />
                </div>
                <h2 className="text-2xl font-bold">Forgot Password?</h2>
                <p className="text-sm text-muted-foreground mt-2">
                  Enter your email and we'll send you a verification code
                </p>
              </div>

              <div className="space-y-6">
                <div>
                  <label htmlFor="email" className="block text-sm font-medium mb-2">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
                    <input
                      id="email"
                      type="email"
                      placeholder="Enter your email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 bg-surface border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand/50 focus:border-brand transition-all"
                      onKeyDown={(e) => e.key === 'Enter' && handleSendCode()}
                    />
                  </div>
                </div>

                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-destructive text-sm text-center"
                  >
                    {error}
                  </motion.div>
                )}

                <Button
                  onClick={handleSendCode}
                  className="w-full bg-warning hover:bg-warning/90 text-warning-foreground"
                  size="lg"
                  disabled={isLoading}
                >
                  {isLoading ? 'Sending...' : 'Send Verification Code'}
                </Button>

                <div className="text-center">
                  <Link 
                    to="/login"
                    className="text-sm text-muted-foreground hover:text-primary transition-colors"
                  >
                    Back to login
                  </Link>
                </div>
              </div>
            </>
          )}

          {/* Code Verification Step */}
          {step === 'code' && (
            <>
              <div className="text-center mb-8">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-primary/10 rounded-2xl mb-4">
                  <Mail className="h-8 w-8 text-primary" />
                </div>
                <h2 className="text-2xl font-bold">Enter Verification Code</h2>
                <p className="text-sm text-muted-foreground mt-2">
                  We've sent a 6-digit code to
                </p>
                <p className="text-sm font-medium mt-1">{email}</p>
              </div>

              <div className="space-y-6">
                <div className="flex justify-center">
                  <InputOTP
                    value={code}
                    onChange={setCode}
                    maxLength={6}
                    onComplete={handleVerifyCode}
                  >
                    <InputOTPGroup className="gap-2">
                      <InputOTPSlot index={0} className="w-12 h-12" />
                      <InputOTPSlot index={1} className="w-12 h-12" />
                      <InputOTPSlot index={2} className="w-12 h-12" />
                      <InputOTPSlot index={3} className="w-12 h-12" />
                      <InputOTPSlot index={4} className="w-12 h-12" />
                      <InputOTPSlot index={5} className="w-12 h-12" />
                    </InputOTPGroup>
                  </InputOTP>
                </div>

                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-destructive text-sm text-center"
                  >
                    {error}
                  </motion.div>
                )}

                <Button
                  onClick={handleVerifyCode}
                  className="w-full bg-warning hover:bg-warning/90 text-warning-foreground"
                  size="lg"
                  disabled={isLoading || code.length !== 6}
                >
                  {isLoading ? 'Verifying...' : 'Verify Code'}
                </Button>

                <div className="text-center">
                  <p className="text-sm text-muted-foreground mb-2">
                    Didn't receive the code?
                  </p>
                  <button
                    onClick={handleResendCode}
                    disabled={!canResend}
                    className={`text-sm font-medium transition-colors ${
                      canResend 
                        ? 'text-primary hover:underline cursor-pointer' 
                        : 'text-muted-foreground cursor-not-allowed'
                    }`}
                  >
                    {canResend 
                      ? 'Resend code' 
                      : `Resend in ${resendTimer}s`}
                  </button>
                </div>
              </div>
            </>
          )}

          {/* Reset Password Step */}
          {step === 'reset' && (
            <>
              <div className="text-center mb-8">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-primary/10 rounded-2xl mb-4">
                  <Lock className="h-8 w-8 text-primary" />
                </div>
                <h2 className="text-2xl font-bold">Reset Your Password</h2>
                <p className="text-sm text-muted-foreground mt-2">
                  Enter your new password below
                </p>
              </div>

              <div className="space-y-6">
                <div>
                  <label htmlFor="newPassword" className="block text-sm font-medium mb-2">
                    New Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
                    <input
                      id="newPassword"
                      type="password"
                      placeholder="New password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 bg-surface border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand/50 focus:border-brand transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="confirmPassword" className="block text-sm font-medium mb-2">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
                    <input
                      id="confirmPassword"
                      type="password"
                      placeholder="Confirm new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 bg-surface border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand/50 focus:border-brand transition-all"
                      onKeyDown={(e) => e.key === 'Enter' && handleResetPassword()}
                    />
                  </div>
                </div>

                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-destructive text-sm text-center"
                  >
                    {error}
                  </motion.div>
                )}

                <Button
                  onClick={handleResetPassword}
                  className="w-full bg-warning hover:bg-warning/90 text-warning-foreground"
                  size="lg"
                  disabled={isLoading}
                >
                  {isLoading ? 'Resetting...' : 'Reset Password'}
                </Button>
              </div>
            </>
          )}
        </div>
      </motion.div>
    </AuthLayout>
  );
}