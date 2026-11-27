import React, { createContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';

// The default only matters outside ThemeProvider, and main.tsx wraps the whole app in it
export const ThemeContext = createContext({ theme: 'light', toggleTheme: () => {} });

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const getInitialTheme = () => {
    const saved = localStorage.getItem('theme');
    if (saved) return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  };

  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    document.body.className = theme;
    localStorage.setItem('theme', theme);
    // The phone's browser bar takes the colour of the app header, which changes with the theme
    document.querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', getComputedStyle(document.body).getPropertyValue('--color-sidebar-bg').trim());
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};