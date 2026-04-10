import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Shield, Lock, Mail } from 'lucide-react';
import { AxiosError } from 'axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/use-toast';
import { adminAPI } from '@/lib/adminAPI';
import { AuthLayout } from '@/components/layouts/AuthLayout';
import { getAdminLoginPrefill } from '@/lib/devLoginPrefill';

const adminLoginPrefill = getAdminLoginPrefill();

export default function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState(adminLoginPrefill.email);
  const [password, setPassword] = useState(adminLoginPrefill.password);
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const data = await adminAPI.login(email, password);

      if (data.success) {
        // Store admin session in localStorage
        localStorage.setItem('adminAuth', JSON.stringify({
          admin: data.data.admin,
          token: data.data.token,
          timestamp: Date.now()
        }));

        toast({
          title: `Welcome ${data.data.admin.name}`,
          description: `Successfully logged in as ${data.data.admin.role}`,
        });

        navigate('/admin/dashboard');
      } else {
        toast({
          title: "Login Failed",
          description: data.message || "Invalid credentials",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Login error:', error);
      let description = 'Network error. Please try again.';
      if (error instanceof AxiosError && error.response?.data) {
        const data = error.response.data as { message?: string };
        if (typeof data.message === 'string' && data.message) {
          description = data.message;
        }
      }
      toast({
        title: 'Login Failed',
        description,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout>
      <motion.div
        className="w-full max-w-md bg-surface/90 backdrop-blur-xl rounded-2xl p-8 shadow-2xl border border-surface-light/10 relative overflow-hidden"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <motion.div
          className="absolute inset-0 bg-gradient-to-br from-brand/5 via-transparent to-accent/5 pointer-events-none"
          animate={{
            opacity: [0.3, 0.6, 0.3],
          }}
          transition={{
            duration: 3,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />

        <motion.div
          className="mb-8 relative z-10 text-center"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.6 }}
        >
          <div className="flex justify-center mb-3">
            <div className="rounded-full bg-brand/15 p-3">
              <Shield className="w-8 h-8 text-brand" aria-hidden />
            </div>
          </div>
          <motion.h2
            className="text-3xl font-bold mb-2 bg-gradient-to-r from-yellow-400 via-orange-500 to-yellow-400 bg-clip-text text-transparent bg-[length:200%_auto]"
            animate={{
              backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'],
            }}
            transition={{
              duration: 3,
              ease: 'linear',
              repeat: Infinity,
              repeatType: 'loop',
            }}
          >
            Admin Portal
          </motion.h2>
          <p className="text-text-muted">Secure access for administrators only</p>
        </motion.div>

        <motion.form
          onSubmit={handleLogin}
          className="space-y-4 relative z-10"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
        >
          <div className="space-y-2">
            <Label htmlFor="email">Admin Email</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
              <Input
                id="email"
                type="email"
                placeholder="admin@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="pl-10 bg-bg border-border/50"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="pl-10 bg-bg border-border/50"
              />
            </div>
          </div>

          <Button
            type="submit"
            className="w-full bg-brand hover:bg-brand-hover text-white"
            disabled={isLoading}
          >
            {isLoading ? 'Authenticating...' : 'Access Admin Panel'}
          </Button>
        </motion.form>

        <motion.div
          className="mt-6 p-4 bg-warning/10 border border-warning/20 rounded-lg relative z-10"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
        >
          <p className="text-sm text-center text-warning">
            <Shield className="inline-block w-4 h-4 mr-1 align-text-bottom" />
            This area is restricted to authorized administrators only
          </p>
        </motion.div>
      </motion.div>
    </AuthLayout>
  );
}