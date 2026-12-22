import React, { useMemo, useRef, useState } from 'react';
import { PLACES, START, clock, planEvening } from '../../lib/evening';
import Slider from './Slider';

const STEP = 15; // minutes per notch

// Pick stops, move curfew, and see the latest time the group can leave.
export default function usePunePocket() {
  const [picked, setPicked] = useState(['FC Road', 'Shaniwar Wada']);
  const [curfew, setCurfew] = useState(22 * 60);
  const timer = useRef(0);
  const plan = useMemo(() => (picked.length ? planEvening(picked, curfew) : null), [picked, curfew]);
  const shape = useMemo(() => ['evening', { plan, curfew, start: START }], [plan, curfew]);
  const last = plan?.stops[plan.stops.length - 1];

  const stop = () => clearInterval(timer.current);
  const toggle = (name) => { stop(); setPicked((all) => (all.includes(name) ? all.filter((x) => x !== name) : [...all, name])); };

  // First time on screen: add stops until the evening breaks, then take one back.
  const intro = () => {
    const steps = [['FC Road', 'Shaniwar Wada'], ['FC Road', 'Shaniwar Wada', 'Koregaon Park'], null, ['FC Road', 'Shaniwar Wada']];
    setPicked(['FC Road']);
    timer.current = setInterval(() => { const next = steps.shift(); if (next) setPicked(next); if (!steps.length) stop(); }, 1150);
    return stop;
  };

  return {
    shape,
    intro,
    handles: [...(plan?.stops ?? []).map((s) => ({ label: s.name })), { label: `Curfew ${clock(curfew)}`, kind: 'side' }],
    describe: (key) => {
      if (key === 'wall') return { title: `Curfew, ${clock(curfew)}`, text: 'The plan aims to be back 15 minutes before.' };
      if (key === 'trip') return { title: 'On the way', text: 'Estimated from distance. The trip back allows for a slow night.' };
      const s = plan.stops[Number(key)];
      return { title: s.name, text: `${clock(s.arrive)} to ${clock(s.leave)}` };
    },
    dock: (
      <>
        <p className="readout" role="status">
          {!plan ? <><strong>{clock(START)}</strong><span>and nowhere to go yet. Pick a stop.</span></>
            : plan.fits ? <><strong>{clock(plan.leaveBy)}</strong><span>is the latest you can leave {last.name}</span></>
              : <><strong>{clock(plan.home)}</strong><span>is when you’d get back. {plan.home > curfew ? 'That’s after curfew.' : 'That’s cutting it too close.'}</span></>}
        </p>
        <div className="chips" role="group" aria-label="Stops for the evening">
          {Object.keys(PLACES).map((name) => <button key={name} aria-pressed={picked.includes(name)} onClick={() => toggle(name)}>{name}</button>)}
        </div>
        <div className="dock-slide">
          <Slider label="Curfew" min={(20 * 60) / STEP} max={(23 * 60 + 30) / STEP} value={curfew / STEP} text={`Curfew at ${clock(curfew)}`} onChange={(v) => { stop(); setCurfew(v * STEP); }} />
          <p className="slide-ends"><span>Curfew at {clock(curfew)}</span></p>
        </div>
        <p className="dock-fine">Leaving a hostel in south Pune at {clock(START)}, four people. The app’s own planner tries every order of stops. Travel times are estimates until real ones are collected.</p>
      </>
    ),
  };
}
