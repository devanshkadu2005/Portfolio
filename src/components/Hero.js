import React, { useEffect, useRef } from 'react';
import { createBrush } from '../lib/brush';
import { RESUME, external, prefersReduced } from '../lib/env';
import art from '../assets/hero-art.webp';
import artSmall from '../assets/hero-art-640.webp';
import photo from '../assets/hero-photo.webp';
import photoSmall from '../assets/hero-photo-640.webp';
import room from '../assets/hero-room.webp';
import roomSmall from '../assets/hero-room-750.webp';

const WORLDS = {
  light: { src: art, small: artSmall, alt: 'Ink and watercolour drawing of Devansh in a black tank top, hands behind the back, face in shadow' },
  dark: { src: photo, small: photoSmall, alt: 'Photo of Devansh at night in a black tank top, hands behind the back, face in shadow' },
};

// Both worlds hold the same layout. The one that is not the current theme sits on
// top, clipped to the brush, and is hidden from keyboards and screen readers.
const World = React.forwardRef(({ name, overlay, figureRef, onLoad }, ref) => {
  const { src, small, alt } = WORLDS[name];
  const Name = overlay ? 'div' : 'h1';
  return (
    <div ref={ref} className={`world${overlay ? ' overlay' : ''}`} data-theme={name}
      aria-hidden={overlay || undefined} {...(overlay ? { inert: '' } : {})}>
      <Name className="hero-name"><span>Devansh</span> <span>Kadu</span></Name>
      <div className="figure" ref={figureRef}>
        {name === 'dark' && ( // the full photo goes behind the name; the same body, cut out, stands in front of it
          <img className="room" src={room} srcSet={`${roomSmall} 750w, ${room} 1125w`} sizes="(max-width: 820px) 117vw, 89vh" width="1125" height="1560" alt="" />
        )}
        <img src={src} srcSet={`${small} 640w, ${src} 960w`} sizes="(max-width: 820px) 100vw, 76vh"
          width="960" height="1260" alt={overlay ? '' : alt} onLoad={onLoad} />
      </div>
      <div className="hero-lead">
        <p className="hero-role">Software Engineer</p>
        <p className="hero-headline">Building scalable systems &amp; full-stack applications.</p>
      </div>
      <div className="hero-about">
        <p>
          I am a Computer Science engineer (Data Science) based in Pune, specializing in <strong>production-grade web platforms</strong>, <strong>AI-powered applications</strong>, and <strong>high-performance backend systems</strong>. From architecting interactive UIs to engineering complex Rust CLI tools and encrypted-query systems, I build robust software that solves real-world problems.
        </p>
        <div className="hero-cta">
          <a href="#projects" className="btn solid">See projects</a>
          <a href={RESUME} {...external} className="btn">Resume</a>
        </div>
      </div>
    </div>
  );
});

const Hero = ({ theme }) => {
  const hero = useRef(null);
  const light = useRef(null);
  const dark = useRef(null);
  const figure = useRef(null);
  const brush = useRef(null);
  const loaded = useRef(0);

  useEffect(() => {
    brush.current = createBrush(hero.current, figure.current, { reduced: prefersReduced() });
    if (loaded.current >= 2) brush.current.playIntro();
    return () => brush.current.destroy();
  }, []);

  useEffect(() => {
    const [base, over] = theme === 'dark' ? [dark, light] : [light, dark];
    brush.current.setOverlay(over.current, base.current);
  }, [theme]);

  const onLoad = () => {
    loaded.current += 1;
    if (loaded.current === 2) brush.current?.playIntro();
  };

  return (
    <section id="home" className="hero" ref={hero}>
      <World name="light" ref={light} overlay={theme === 'dark'} figureRef={figure} onLoad={onLoad} />
      <World name="dark" ref={dark} overlay={theme !== 'dark'} onLoad={onLoad} />
    </section>
  );
};

export default Hero;
