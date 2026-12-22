import React from 'react';
import { EMAIL, RESUME, external } from '../lib/env';

const Row = ({ back }) => (
  <div className={`marquee${back ? ' back' : ''}`}>
    {[0, 1, 2, 3, 4, 5].map((i) => <span key={i}>Let’s build together</span>)}
  </div>
);

// The footer always shows the opposite world to the rest of the page.
const Contact = ({ theme, notify }) => {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      notify('Email address copied');
    } catch (_) {
      notify(`Copy failed. The address is ${EMAIL}`);
    }
  };

  return (
    <section id="contact" className="contact" data-theme={theme === 'dark' ? 'light' : 'dark'}>
      <h2 className="sr-only">Let’s build together.</h2>
      <div className="marquees" aria-hidden="true"><Row /><Row back /></div>
      <div className="wrap contact-body">
        <a href={`mailto:${EMAIL}`} className="contact-email">{EMAIL}</a>
        <div className="contact-links">
          <button className="btn solid" onClick={copy}>Copy email</button>
          <a className="btn" href="https://github.com/devanshkadu2005" {...external}>GitHub</a>
          <a className="btn" href="https://linkedin.com/in/devanshkadu2005" {...external}>LinkedIn</a>
          <a className="btn" href={RESUME} {...external}>Resume</a>
        </div>
      </div>
      <footer className="wrap">
        <span>© {new Date().getFullYear()} Devansh Kadu</span>
        <span>Built with React and three.js</span>
      </footer>
    </section>
  );
};

export default Contact;
