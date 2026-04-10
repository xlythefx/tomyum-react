import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Lock, Eye, EyeOff, Shield, Key, RefreshCw, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PinInput } from '@/components/shared/PinInput';
import { AuthLayout } from '@/components/layouts/AuthLayout';
import { GoogleSignInButton } from '@/components/auth/GoogleSignInButton';
import axios from 'axios';
import { toast } from 'sonner';
import { authAPI } from '@/lib/api';
import { isDuplicateEmailRegistrationError } from '@/lib/utils';
import dragonIcon from '@/assets/dragon-icon.png';
import shieldIcon from '@/assets/shield-icon.png';

export default function Register() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [pin, setPin] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCreateWallet = () => {
    setStep(1);
    setError('');
  };

  const handleEmailContinue = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!name) {
      setError('Please enter your name');
      return;
    }
    if (!email) {
      setError('Please enter your email');
      return;
    }
    if (!/\S+@\S+\.\S+/.test(email)) {
      setError('Please enter a valid email');
      return;
    }
    setStep(2);
    setError('');
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!password || !confirmPassword) {
      setError('Please fill in all fields');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setStep(3);
    setError('');
  };

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const digits = pin.replace(/\D/g, '');

    if (digits.length !== 6) {
      setError('PIN must be exactly 6 digits');
      return;
    }

    setIsLoading(true);

    try {
      const response = await authAPI.register(name, email, password, digits);
      
      if (response.success) {
        navigate('/verify-email', { 
          state: { 
            email: email,
            message: 'Registration successful! Please verify your email.' 
          } 
        });
      } else {
        setError(response.message || 'Registration failed');
      }
    } catch (error: unknown) {
      if (axios.isAxiosError(error) && !error.response) {
        setError(
          'Cannot reach the API. Set VITE_API_BASE_URL in .env to your Laravel URL, restart the dev server, and ensure the backend is running (see cursor.md).'
        );
        return;
      }
      const axiosData = axios.isAxiosError(error) ? error.response?.data : undefined;
      const data = axiosData as
        | { message?: string; errors?: Record<string, string[] | string> }
        | undefined;

      if (
        data &&
        isDuplicateEmailRegistrationError(data.errors, data.message)
      ) {
        setError('');
        toast.error('This email is already registered', {
          description: 'Use a different email or sign in if you already have an account.',
          duration: 5200,
          position: 'top-center',
        });
        return;
      }

      console.error('Registration error:', error);
      if (data?.errors) {
        const first = Object.values(data.errors)[0];
        setError(Array.isArray(first) ? first[0] : String(first));
      } else if (data?.message) {
        setError(data.message);
      } else {
        setError('Network error. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleBack = () => {
    if (step > 0) {
      setStep(step - 1);
      setError('');
    } else {
      navigate('/login');
    }
  };

  return (
    <AuthLayout>
      <div className="w-full max-w-md mx-auto">
        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.div
              key="step0"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-card/30 backdrop-blur-lg rounded-2xl p-8 shadow-2xl border border-border/50"
            >
              <button
                onClick={handleBack}
                className="mb-6 p-2 rounded-lg hover:bg-accent/20 transition-colors"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>

              <div className="flex justify-center mb-6">
                <motion.div 
                  className="w-24 h-24 bg-primary/10 rounded-2xl flex items-center justify-center"
                  animate={{
                    y: [0, -10, 0],
                  }}
                  transition={{
                    duration: 3,
                    ease: "easeInOut",
                    repeat: Infinity,
                    repeatType: "loop"
                  }}
                >
                  <img src={dragonIcon} alt="Dragon" className="h-16 w-16 object-contain" />
                </motion.div>
              </div>

              <h1 className="text-2xl font-bold text-center mb-2">Create with Email & Social</h1>

              <div className="space-y-4 mt-8">
                <div className="flex gap-3">
                  <Key className="h-5 w-5 text-primary mt-0.5" />
                  <div>
                    <h3 className="font-semibold mb-1">Seamless login</h3>
                    <p className="text-sm text-muted-foreground">
                      Quick access with email or social accounts.
                    </p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <Shield className="h-5 w-5 text-primary mt-0.5" />
                  <div>
                    <h3 className="font-semibold mb-1">Cutting-edge security</h3>
                    <p className="text-sm text-muted-foreground">
                      Your data stays safe with top-tier protection.
                    </p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <RefreshCw className="h-5 w-5 text-primary mt-0.5" />
                  <div>
                    <h3 className="font-semibold mb-1">Easy recovery</h3>
                    <p className="text-sm text-muted-foreground">
                      Regain access anytime with your recovery password.
                    </p>
                  </div>
                </div>
              </div>

              <Button
                onClick={handleCreateWallet}
                className="w-full mt-8 bg-warning hover:bg-warning/90 text-warning-foreground"
                size="lg"
              >
                Create new wallet
              </Button>
            </motion.div>
          )}

          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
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
                  className="inline-flex items-center justify-center w-16 h-16 mb-4"
                  animate={{
                    y: [-10, 10, -10],
                  }}
                  transition={{
                    duration: 4,
                    ease: "easeInOut",
                    repeat: Infinity,
                    repeatType: "loop"
                  }}
                >
                  <img src={shieldIcon} alt="Shield" className="h-16 w-16 object-contain" />
                </motion.div>
                <motion.p 
                  className="text-lg font-medium bg-gradient-to-r from-yellow-400 via-orange-500 to-yellow-400 bg-clip-text text-transparent bg-[length:200%_auto]"
                  animate={{
                    backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"],
                  }}
                  transition={{
                    duration: 3,
                    ease: "linear",
                    repeat: Infinity,
                    repeatType: "loop"
                  }}
                >
                  Transforming Finance in Thailand
                </motion.p>
              </div>

              <form onSubmit={handleEmailContinue} className="space-y-4">
                <div>
                  <Input
                    type="text"
                    placeholder="Enter your full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="h-12 bg-surface border-border text-foreground placeholder:text-muted-foreground"
                    autoFocus
                  />
                </div>
                <div>
                  <Input
                    type="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-12 bg-surface border-border text-foreground placeholder:text-muted-foreground"
                  />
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

                <Button type="submit" className="w-full bg-warning hover:bg-warning/90 text-warning-foreground" size="lg">
                  Continue
                </Button>

                <GoogleSignInButton />
              </form>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-card/30 backdrop-blur-lg rounded-2xl p-8 shadow-2xl border border-border/50"
            >
              <button
                onClick={handleBack}
                className="mb-6 p-2 rounded-lg hover:bg-accent/20 transition-colors"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>

              <div className="text-center mb-8">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-primary/10 rounded-2xl mb-4">
                  <Lock className="h-8 w-8 text-primary" />
                </div>
                <h2 className="text-2xl font-bold">Create Password</h2>
                <p className="text-sm text-muted-foreground mt-2">
                  Secure your wallet with a strong password
                </p>
              </div>

              <form onSubmit={handlePasswordSubmit} className="space-y-4" noValidate>
                <div className="relative">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-12 pr-12 bg-surface border-border text-foreground placeholder:text-muted-foreground"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>

                <div className="relative">
                  <Input
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="Confirm password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="h-12 pr-12 bg-surface border-border text-foreground placeholder:text-muted-foreground"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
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

                <div className="space-y-2 text-xs text-muted-foreground">
                  <p className="flex items-center gap-2">
                    <span className={password.length >= 6 ? 'text-green-500' : ''}>
                      {'\u2022'} At least 6 characters
                    </span>
                  </p>
                  <p className="flex items-center gap-2">
                    <span className={password === confirmPassword && password.length > 0 ? 'text-green-500' : ''}>
                      {'\u2022'} Passwords match
                    </span>
                  </p>
                </div>

                <Button type="submit" className="w-full bg-warning hover:bg-warning/90 text-warning-foreground" size="lg">
                  Continue
                </Button>
              </form>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-card/30 backdrop-blur-lg rounded-2xl p-8 shadow-2xl border border-border/50"
            >
              <button
                type="button"
                onClick={handleBack}
                className="mb-6 p-2 rounded-lg hover:bg-accent/20 transition-colors"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>

              <div className="text-center mb-8">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-primary/10 rounded-2xl mb-4">
                  <Shield className="h-8 w-8 text-primary" />
                </div>
                <h2 className="text-2xl font-bold">Wallet PIN</h2>
                <p className="text-sm text-muted-foreground mt-2">
                  Enter a 6-digit PIN to unlock the app after each browser session.
                </p>
              </div>

              <form onSubmit={handlePinSubmit} className="space-y-5">
                <PinInput value={pin} onChange={setPin} autoFocus />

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
                  type="submit"
                  className="w-full bg-warning hover:bg-warning/90 text-warning-foreground"
                  size="lg"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                      Creating wallet...
                    </>
                  ) : (
                    'Create wallet'
                  )}
                </Button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </AuthLayout>
  );
}
