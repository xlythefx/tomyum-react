import React, { createContext, useContext, useState, useLayoutEffect, useMemo } from 'react';
import { flushSync } from 'react-dom';
import { useLocation } from 'react-router-dom';

/** These routes always use dark theme; light mode only applies inside the wallet app. */
const ROUTES_ALWAYS_DARK = new Set([
  '/',
  '/login',
  '/register',
  '/enter-pin',
  '/forgot-password',
  '/verify-email',
  '/maintenance',
  '/withdrawals-suspended',
  '/admin/login',
]);

function isRouteAlwaysDark(pathname: string): boolean {
  return ROUTES_ALWAYS_DARK.has(pathname);
}

interface ThemeContextType {
  /** Persisted user preference (light toggle). */
  isDarkMode: boolean;
  /** Actual theme on screen (forced dark on login/register/pin/etc.). */
  resolvedDark: boolean;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { pathname } = useLocation();
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const saved = localStorage.getItem('theme');
    return saved ? saved === 'dark' : true;
  });

  const resolvedDark = useMemo(
    () => isRouteAlwaysDark(pathname) || isDarkMode,
    [pathname, isDarkMode]
  );

  useLayoutEffect(() => {
    localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');
  }, [isDarkMode]);

  useLayoutEffect(() => {
    document.documentElement.classList.toggle('dark', resolvedDark);
  }, [resolvedDark]);

  const toggleTheme = () => {
    const run = () => {
      flushSync(() => {
        setIsDarkMode((d) => !d);
      });
    };
    if (typeof document.startViewTransition === 'function') {
      document.startViewTransition(run);
    } else {
      run();
    }
  };

  return (
    <ThemeContext.Provider value={{ isDarkMode, resolvedDark, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
