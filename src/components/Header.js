import React, { useEffect, useRef, useState } from 'react';
import { RESUME, external } from '../lib/env';

const LINKS = [
  ['experience', 'Experience'],
  ['projects', 'Projects'],
  ['skills', 'Expertise'],
  ['contact', 'Contact'],
];

const Header = ({ theme, toggleTheme }) => {
  const [active, setActive] = useState(null);
  const [pill, setPill] = useState({ left: 0, width: 0 });
  const refs = useRef({});

  useEffect(() => {
    const read = () => {
      const line = window.innerHeight * 0.4;
      let now = null;
      LINKS.forEach(([id]) => {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) now = id;
      });
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) now = 'contact';
      setActive(now);
    };
    read();
    window.addEventListener('scroll', read, { passive: true });
    return () => window.removeEventListener('scroll', read);
  }, []);

  useEffect(() => {
    const place = () => {
      const el = refs.current[active];
      if (el) setPill({ left: el.offsetLeft, width: el.offsetWidth });
    };
    place();
    document.fonts?.ready.then(place);
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [active]);

  return (
    <header className="nav">
      <nav aria-label="Main">
        <a href="#home" className="nav-mark" aria-label="Devansh Kadu, back to top">DK</a>
        <span className={`nav-pill${active ? ' on' : ''}`} style={pill} aria-hidden="true" />
        {LINKS.map(([id, label]) => (
          <a key={id} href={`#${id}`} ref={(el) => { refs.current[id] = el; }}
            className={active === id ? 'on' : ''} aria-current={active === id ? 'true' : undefined}>{label}</a>
        ))}
        <a href={RESUME} {...external} className="nav-resume">Resume</a>
        <button className="nav-theme" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to the light theme' : 'Switch to the dark theme'}>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            {theme === 'dark'
              ? <><circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.5 1.5M17.2 17.2l1.5 1.5M5.3 18.7l1.5-1.5M17.2 6.8l1.5-1.5" /></>
              : <path d="M20 14.2A8.2 8.2 0 0 1 9.8 4a8.2 8.2 0 1 0 10.2 10.2z" strokeLinejoin="round" />}
          </svg>
        </button>
      </nav>
    </header>
  );
};

export default Header;
