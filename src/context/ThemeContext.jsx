import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { triggerHaptic } from '../utils/haptics';

const ThemeContext = createContext();

const getSystemPrefersDark = () => {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
};

export const ThemeProvider = ({ children }) => {
  // 'light' | 'dark' | 'system'
  const [themeMode, setThemeMode] = useState(() => {
    try {
      return localStorage.getItem('altum_theme') || 'light';
    } catch {
      return 'light';
    }
  });

  const [reduceBlur, setReduceBlur] = useState(() => {
    try {
      return localStorage.getItem('altum_reduce_blur') === 'true';
    } catch {
      return false;
    }
  });

  const [hideBalances, setHideBalances] = useState(() => {
    try {
      return localStorage.getItem('altum_hide_balances') === 'true';
    } catch {
      return false;
    }
  });

  const [systemDark, setSystemDark] = useState(getSystemPrefersDark);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => setSystemDark(e.matches);
    if (mq.addEventListener) {
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    mq.addListener(onChange);
    return () => mq.removeListener(onChange);
  }, []);

  const resolvedTheme = useMemo(() => {
    if (themeMode === 'system') return systemDark ? 'dark' : 'light';
    return themeMode;
  }, [themeMode, systemDark]);

  const isDark = resolvedTheme === 'dark';

  useEffect(() => {
    try {
      localStorage.setItem('altum_theme', themeMode);
    } catch {
      // ignore storage failure
    }
  }, [themeMode]);

  useEffect(() => {
    try {
      localStorage.setItem('altum_reduce_blur', String(reduceBlur));
    } catch {
      // ignore storage failure
    }
  }, [reduceBlur]);

  useEffect(() => {
    try {
      localStorage.setItem('altum_hide_balances', String(hideBalances));
    } catch {
      // ignore storage failure
    }
  }, [hideBalances]);

  // Apply theme attributes + sync browser/WebView status-bar color
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', resolvedTheme);
    root.setAttribute('data-reduce-blur', String(reduceBlur));
    root.style.colorScheme = resolvedTheme;

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', resolvedTheme === 'dark' ? '#050814' : '#e6ecff');
    }
  }, [resolvedTheme, reduceBlur]);

  const toggleTheme = () => {
    triggerHaptic('selection');
    setThemeMode((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const toggleReduceBlur = () => {
    triggerHaptic('selection');
    setReduceBlur((prev) => !prev);
  };

  const toggleHideBalances = () => {
    triggerHaptic('light');
    setHideBalances((prev) => !prev);
  };

  return (
    <ThemeContext.Provider
      value={{
        themeMode,
        setThemeMode,
        resolvedTheme,
        isDark,
        toggleTheme,
        reduceBlur,
        setReduceBlur,
        toggleReduceBlur,
        hideBalances,
        setHideBalances,
        toggleHideBalances
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
