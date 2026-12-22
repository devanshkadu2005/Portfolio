import React, { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import './App.css';
import Header from './components/Header';
import Hero from './components/Hero';
import Experience from './components/Experience';
import Projects from './components/Projects';
import Skills from './components/Skills';
import Contact from './components/Contact';
import { prefersReduced } from './lib/env';

// "light" is the paper world (the drawing), "dark" is the night world (the photo).
const readTheme = () => (document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

function App() {
  const [theme, setTheme] = useState(readTheme);
  const [toast, setToast] = useState(null);
  const timer = useRef(0);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const toggleTheme = (e) => {
    const next = theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('theme', next); } catch (_) { /* private mode */ }
    const apply = () => {
      document.documentElement.setAttribute('data-theme', next);
      flushSync(() => setTheme(next));
    };
    if (!document.startViewTransition || prefersReduced()) { apply(); return; }
    const r = e.currentTarget.getBoundingClientRect();
    document.documentElement.style.setProperty('--vx', `${r.left + r.width / 2}px`);
    document.documentElement.style.setProperty('--vy', `${r.top + r.height / 2}px`);
    document.startViewTransition(apply);
  };

  const notify = useCallback((text) => {
    clearTimeout(timer.current);
    setToast({ text, on: true });
    timer.current = setTimeout(() => setToast((t) => t && { ...t, on: false }), 2400);
  }, []);

  const openProject = (id) => {
    document.getElementById(`project-${id}`).scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth' });
  };

  return (
    <>
      <svg width="0" height="0" className="defs" aria-hidden="true">
        <filter id="rough" x="-3%" y="-3%" width="106%" height="106%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency=".016 .03" numOctaves="5" seed="7" />
          <feDisplacementMap in="SourceGraphic" scale="30" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <Header theme={theme} toggleTheme={toggleTheme} />
      <main>
        <Hero theme={theme} />
        <Experience />
        <Projects />
        <Skills onOpen={openProject} />
        <Contact theme={theme} notify={notify} />
      </main>
      <div className={`toast${toast?.on ? ' on' : ''}`} role="status">{toast?.text}</div>
    </>
  );
}

export default App;
