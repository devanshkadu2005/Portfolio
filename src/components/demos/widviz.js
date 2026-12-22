import React, { useMemo, useRef, useState } from 'react';
import Slider from './Slider';

const keep = (t) => Math.round(2 ** (10 - 6 * t)); // 1,024 frames down to 16

export default function useWidviz() {
  const [t, setT] = useState(0);
  const raf = useRef(0);
  const kept = keep(t);
  const shape = useMemo(() => ['reel', { t, kept }], [t, kept]);
  const stop = () => cancelAnimationFrame(raf.current);

  // First time on screen: condense the reel once, then hand over the slider.
  const intro = () => {
    const from = performance.now() + 900;
    const step = (now) => {
      const at = Math.min(1, Math.max(0, (now - from) / 2600));
      setT(Math.round(at * 100) / 100);
      if (at < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return stop;
  };

  return {
    shape,
    intro,
    dock: (
      <>
        <p className="readout"><strong>{kept.toLocaleString('en-US')}</strong><span>of 1,024 frames kept</span></p>
        <Slider label="How far to condense the video" min={0} max={100} value={Math.round(t * 100)} text={`${kept} of 1,024 frames kept`} onChange={(v) => { stop(); setT(v / 100); }} />
        <p className="slide-ends"><span>Full video</span><span>Summary</span></p>
        <p className="dock-note">Slide back and forth between the whole video and the few moments worth studying.</p>
        <p className="dock-fine">A picture of the idea. The real processing runs in the desktop app.</p>
      </>
    ),
  };
}
