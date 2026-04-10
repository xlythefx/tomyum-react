import { AuthLayout } from '@/components/layouts/AuthLayout';
import { EmailLoginForm } from '@/components/auth/EmailLoginForm';
import { motion } from 'framer-motion';
import { useNavigate, Link } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { useEffect, useState } from 'react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api';

const Login = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuthStore();
  const [isCheckingMaintenance, setIsCheckingMaintenance] = useState(true);
  
  // Check maintenance mode on component load
  useEffect(() => {
    const checkMaintenanceMode = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/maintenance-status`, {
          method: 'GET',
          headers: {
            'Accept': 'application/json',
          },
        });

        if (response.ok) {
          const data = await response.json();
          
          // If maintenance mode is enabled, redirect to maintenance page
          if (data.maintenance_mode) {
            navigate('/maintenance');
            return;
          }
        }
      } catch (error) {
        console.error('Error checking maintenance mode:', error);
        // If there's an error, continue normally
      } finally {
        setIsCheckingMaintenance(false);
      }
    };

    checkMaintenanceMode();
  }, [navigate]);
  
  // Check if user is already authenticated on component load
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard');
    }
  }, [isAuthenticated, navigate]);
  
  // Don't render login form if user is already authenticated or checking maintenance
  if (isAuthenticated || isCheckingMaintenance) {
    return null;
  }
  
  return (
    <AuthLayout>
      <motion.div 
        className="bg-surface/90 backdrop-blur-xl rounded-2xl p-8 shadow-2xl border border-surface-light/10 relative overflow-hidden"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        {/* Animated gradient overlay */}
        <motion.div
          className="absolute inset-0 bg-gradient-to-br from-brand/5 via-transparent to-accent/5 pointer-events-none"
          animate={{
            opacity: [0.3, 0.6, 0.3],
          }}
          transition={{
            duration: 3,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
        
        <motion.div 
          className="mb-8 relative z-10 text-center"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.6 }}
        >
          <motion.h2 
            className="text-3xl font-bold mb-2 bg-gradient-to-r from-yellow-400 via-orange-500 to-yellow-400 bg-clip-text text-transparent bg-[length:200%_auto]"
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
            Welcome Back
          </motion.h2>
          <p className="text-text-muted">Sign in to access your wallet</p>
        </motion.div>
        
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="relative z-10"
        >
          <EmailLoginForm />
        </motion.div>
        
        <motion.div 
          className="mt-4 text-center relative z-20"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.85 }}
        >
          <Link 
            to="/forgot-password"
            className="text-sm text-primary hover:text-primary/80 font-medium transition-colors inline-block hover:underline relative z-20"
            style={{ position: 'relative', zIndex: 20 }}
          >
            Forgot Password?
          </Link>
        </motion.div>

        <motion.p 
          className="mt-6 text-center text-sm text-text-muted relative z-10"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.9 }}
        >
          Don't have an account?{' '}
          <motion.button 
            className="text-accent hover:text-accent-hover font-medium transition-colors relative"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => navigate('/register')}
          >
            Sign up
            <motion.span
              className="absolute -bottom-1 left-0 right-0 h-0.5 bg-gradient-accent"
              initial={{ scaleX: 0 }}
              whileHover={{ scaleX: 1 }}
              transition={{ duration: 0.2 }}
            />
          </motion.button>
        </motion.p>
      </motion.div>
    </AuthLayout>
  );
};

export default Login;