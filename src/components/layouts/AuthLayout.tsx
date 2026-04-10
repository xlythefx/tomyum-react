import { motion } from 'framer-motion';
import { ReactNode, useMemo } from 'react';
import tomyumLogo from '@/assets/tomyum-logo.png';

interface AuthLayoutProps {
  children: ReactNode;
}

export const AuthLayout = ({ children }: AuthLayoutProps) => {
  // Stable positions — avoid Math.random() on every parent re-render (e.g. typing in inputs).
  const fireParticleStyles = useMemo(
    () =>
      [...Array(12)].map(() => ({
        left: `${Math.random() * 100}%`,
        top: `${Math.random() * 100}%`,
      })),
    []
  );
  const fireSparkStyles = useMemo(
    () =>
      [...Array(8)].map(() => ({
        left: `${Math.random() * 100}%`,
        top: `${Math.random() * 100}%`,
      })),
    []
  );

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center overflow-hidden px-8 pb-8 pt-[max(2rem,env(safe-area-inset-top,0px))]">
      {/* Enhanced Fire-themed Background Effects */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        {/* Main Fire Orbs */}
        <motion.div 
          className="absolute top-1/4 left-1/4 w-96 h-96 bg-gradient-to-br from-orange-500/20 via-red-500/15 to-yellow-500/10 rounded-full blur-3xl"
          animate={{
            x: [0, 50, 0],
            y: [0, 30, 0],
            scale: [1, 1.2, 1],
          }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        />
        <motion.div 
          className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-gradient-to-br from-yellow-500/20 via-orange-500/15 to-red-500/10 rounded-full blur-3xl"
          animate={{
            x: [0, -50, 0],
            y: [0, -30, 0],
            scale: [1, 1.3, 1],
          }}
          transition={{
            duration: 10,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        />
        
        {/* Additional Fire Layers */}
        <motion.div 
          className="absolute top-1/2 left-1/2 w-64 h-64 bg-gradient-to-r from-red-500/10 to-orange-500/10 rounded-full blur-2xl"
          animate={{
            x: [0, 30, -20, 0],
            y: [0, -20, 30, 0],
            rotate: [0, 180, 360],
          }}
          transition={{
            duration: 12,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        />
        
        {/* Fire Particles */}
        {fireParticleStyles.map((style, i) => (
          <motion.div
            key={i}
            className="absolute w-3 h-3 bg-gradient-to-br from-orange-400 to-red-500 rounded-full shadow-lg"
            style={style}
            animate={{
              y: [-30, 30, -30],
              x: [-15, 15, -15],
              opacity: [0.2, 0.8, 0.2],
              scale: [0.5, 1.2, 0.5],
            }}
            transition={{
              duration: 4 + i * 0.3,
              repeat: Infinity,
              ease: "easeInOut",
              delay: i * 0.15,
            }}
          />
        ))}
        
        {/* Fire Sparks */}
        {fireSparkStyles.map((style, i) => (
          <motion.div
            key={`spark-${i}`}
            className="absolute w-1 h-1 bg-yellow-400 rounded-full"
            style={style}
            animate={{
              y: [-40, 40, -40],
              x: [-20, 20, -20],
              opacity: [0, 1, 0],
              scale: [0, 1.5, 0],
            }}
            transition={{
              duration: 2 + i * 0.2,
              repeat: Infinity,
              ease: "easeInOut",
              delay: i * 0.25,
            }}
          />
        ))}
        
        {/* Fire Wave Effects */}
        <motion.div 
          className="absolute inset-0 bg-gradient-to-t from-transparent via-orange-500/5 to-transparent"
          animate={{
            opacity: [0, 0.3, 0],
          }}
          transition={{
            duration: 6,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      </div>
      
      {/* Centered Login Form */}
      <motion.div
        initial={{ y: 20, opacity: 0, scale: 0.95 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, type: "spring", stiffness: 100 }}
        className="w-full max-w-md relative z-10"
      >
        {/* Enhanced Logo and Title with Fire Effects */}
        <motion.div 
          className="text-center mb-8"
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <motion.div 
            className="w-20 h-20 mx-auto mb-6 relative"
            whileHover={{ scale: 1.15 }}
            transition={{ type: "spring", stiffness: 300 }}
          >
            {/* Multiple Fire Glow Layers */}
            <motion.div
              className="absolute inset-0 bg-gradient-to-br from-orange-500/30 to-red-500/20 rounded-full blur-3xl"
              animate={{
                scale: [1, 1.4, 1],
                opacity: [0.4, 0.7, 0.4],
                rotate: [0, 180, 360],
              }}
              transition={{
                duration: 3,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            />
            <motion.div
              className="absolute inset-0 bg-gradient-to-br from-yellow-500/20 to-orange-500/15 rounded-full blur-2xl"
              animate={{
                scale: [1, 1.2, 1],
                opacity: [0.3, 0.6, 0.3],
                rotate: [360, 180, 0],
              }}
              transition={{
                duration: 2.5,
                repeat: Infinity,
                ease: "easeInOut",
                delay: 0.5,
              }}
            />
            <motion.div
              className="absolute inset-0 bg-gradient-to-br from-red-500/15 to-yellow-500/10 rounded-full blur-xl"
              animate={{
                scale: [1, 1.1, 1],
                opacity: [0.2, 0.5, 0.2],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut",
                delay: 1,
              }}
            />
            
            {/* Fire Sparks around Logo */}
            {[...Array(6)].map((_, i) => (
              <motion.div
                key={`logo-spark-${i}`}
                className="absolute w-2 h-2 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full"
                style={{
                  left: `${50 + Math.cos(i * 60 * Math.PI / 180) * 40}%`,
                  top: `${50 + Math.sin(i * 60 * Math.PI / 180) * 40}%`,
                }}
                animate={{
                  scale: [0, 1.5, 0],
                  opacity: [0, 1, 0],
                  rotate: [0, 360],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: i * 0.3,
                }}
              />
            ))}
            
            <img 
              src={tomyumLogo} 
              alt="TomYum Logo" 
              className="w-full h-full object-contain relative z-10 drop-shadow-2xl"
            />
          </motion.div>
          
          {/* Flaming Text Animation */}
          <motion.h1 
            className="text-4xl font-bold mb-3 relative"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <motion.span
              className="bg-gradient-to-r from-yellow-400 via-orange-500 via-red-500 to-yellow-400 bg-clip-text text-transparent bg-[length:200%_auto]"
              animate={{
                backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"],
                filter: [
                  "drop-shadow(0 0 10px rgba(251, 191, 36, 0.5))",
                  "drop-shadow(0 0 20px rgba(251, 146, 60, 0.8))",
                  "drop-shadow(0 0 10px rgba(251, 191, 36, 0.5))",
                ],
              }}
              transition={{
                backgroundPosition: {
                  duration: 3,
                  ease: "linear",
                  repeat: Infinity,
                  repeatType: "loop"
                },
                filter: {
                  duration: 2,
                  ease: "easeInOut",
                  repeat: Infinity,
                }
              }}
            >
              TomYum
            </motion.span>
            
            {/* Text Fire Effect */}
            <motion.div
              className="absolute inset-0 bg-gradient-to-r from-transparent via-yellow-400/20 to-transparent"
              animate={{
                x: ["-100%", "100%"],
                opacity: [0, 0.8, 0],
              }}
              transition={{
                x: {
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeInOut",
                  repeatDelay: 3,
                },
                opacity: {
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeInOut",
                  repeatDelay: 3,
                }
              }}
            />
          </motion.h1>
          
          {/* Enhanced Subtitle */}
          <motion.p 
            className="text-text-muted text-lg font-medium"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <motion.span
              className="bg-gradient-to-r from-orange-400 to-yellow-400 bg-clip-text text-transparent"
              animate={{
                opacity: [0.7, 1, 0.7],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            >
              Spend with freedom
            </motion.span>
          </motion.p>
        </motion.div>
        
        {children}
      </motion.div>
    </div>
  );
};