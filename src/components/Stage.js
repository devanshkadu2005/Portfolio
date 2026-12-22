import React, { useEffect, useRef, useState } from 'react';
import { prefersReduced } from '../lib/env';

const KEYS = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10, Home: -100, End: 100 };

const movable = (demo) => demo.handles?.[0]?.value !== undefined;

// The 3D object with its controls directly underneath. On wide screens one stage is
// shared by every project; on narrow ones each project gets its own.
const Stage = ({ demos, id }) => {
  const [flat, setFlat] = useState(false); // no WebGL: the controls still work
  const [tip, setTip] = useState(null);
  const [round, setRound] = useState(0); // a new canvas each time the scene comes back
  const canvas = useRef(null);
  const stage = useRef(null);
  const knobs = useRef([]);
  const pull = useRef(null);
  const now = useRef(null);
  const demo = demos[id];
  now.current = demo;

  // grab a number, either by its label or by the column under it
  const grab = (i, e) => {
    knobs.current[i].setPointerCapture(e.pointerId);
    pull.current = { i, y: e.clientY, from: now.current.handles[i].value, per: stage.current?.perPixel() ?? 0.6 };
  };

  useEffect(() => {
    let gone = false;
    let started = false;
    const el = canvas.current;
    const io = new IntersectionObserver((seen) => {
      const e = seen[seen.length - 1]; // several can arrive at once, and only the latest is true
      if (!e.isIntersecting) { // far away: let the scene go, since phones only allow a few at once
        if (started) setRound((n) => n + 1);
        return;
      }
      if (started) return;
      started = true;
      import('../lib/stage').then(({ createStage }) => {
        if (gone) return;
        stage.current = createStage(el, {
          reduced: prefersReduced(),
          onLabels: (points) => points.forEach(([x, y], i) => {
            if (knobs.current[i]) knobs.current[i].style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
          }),
          onGrab: (box, e) => {
            const d = now.current;
            if (box < 0 || !movable(d)) return false;
            grab(Math.floor(box / 256), e);
            return true;
          },
          onHover: (box, e) => {
            const d = now.current;
            const what = stage.current?.info(box);
            const info = what === undefined ? null : d.describe?.(what);
            el.style.cursor = box < 0 ? '' : info ? 'crosshair' : movable(d) ? 'ns-resize' : '';
            stage.current?.mark(info ? what : undefined);
            if (!info) { setTip(null); return; }
            const r = el.getBoundingClientRect();
            setTip({ ...info, x: Math.min(r.width - 125, Math.max(125, e.clientX - r.left)), y: e.clientY - r.top });
          },
        });
        stage.current.show(...now.current.shape);
      }).catch(() => { if (!gone) setFlat(true); });
    }, { rootMargin: '600px' });
    io.observe(el);
    return () => {
      gone = true;
      io.disconnect();
      stage.current?.destroy();
      stage.current = null;
    };
  }, [round]);

  useEffect(() => { setTip(null); stage.current?.show(...demo.shape); }, [demo.shape]);

  const drag = (e) => {
    const p = pull.current;
    if (p && e.currentTarget.hasPointerCapture(e.pointerId)) demo.setValue(p.i, p.from + (p.y - e.clientY) * p.per);
  };
  const onKey = (i, value) => (e) => {
    if (!KEYS[e.key]) return;
    e.preventDefault();
    demo.setValue(i, value + KEYS[e.key]);
  };

  return (
    <div className={`stage${flat ? ' flat' : ''}`}>
      <div className="stage-view">
        <canvas key={round} ref={canvas} aria-hidden="true" />
        {demo.handles?.map(({ value, label, kind = 'tag' }, i) => ( // a number to drag, or a label that only follows
          <div key={i} className={`knob${label ? ` ${kind}` : ''}`} ref={(el) => { knobs.current[i] = el; }}
            {...(label ? {} : {
              role: 'slider', tabIndex: 0, 'aria-label': `Number ${i + 1}`, 'aria-orientation': 'vertical',
              'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': value,
              onPointerDown: (e) => grab(i, e), onPointerMove: drag, onKeyDown: onKey(i, value),
            })}>
            {label ?? (
              <>
                {value}
                <svg viewBox="0 0 10 16" aria-hidden="true"><path d="M1.5 5.5 5 2l3.5 3.5M1.5 10.5 5 14l3.5-3.5" /></svg>
              </>
            )}
          </div>
        ))}
        {tip && <p className={`tip${tip.y < 130 ? ' under' : ''}`} style={{ left: tip.x, top: tip.y }}><strong>{tip.title}</strong> {tip.text}</p>}
      </div>
      <div className="docks">
        {Object.entries(demos).map(([key, d]) => (
          <div key={key} className={`dock${key === id ? ' on' : ''}`} inert={key === id ? undefined : ''}>{d.dock}</div>
        ))}
      </div>
    </div>
  );
};

export default Stage;
