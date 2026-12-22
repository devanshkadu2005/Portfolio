import React, { useMemo, useRef, useState } from 'react';
import { readLine } from '../../lib/prescription';

const SAMPLES = [
  ['A normal course', 'Tab Amoxicillin 500mg 1-0-1 x 5 days'],
  ['Only if needed', 'Tab Paracetamol 650mg SOS'],
  ['Stopped', 'STOP Tab Aspirin 75 mg OD'],
  ['No end date', 'Cap Omeprazole 20 mg BD'],
];
const DAYS = { day: 1, week: 7, month: 30 };
const EVERY = { od: [1, 0, 0], 'once daily': [1, 0, 0], morning: [1, 0, 0], bd: [1, 0, 1], 'twice daily': [1, 0, 1], tds: [1, 1, 1], tid: [1, 1, 1], 'thrice daily': [1, 1, 1], hs: [0, 0, 1], night: [0, 0, 1], bedtime: [0, 0, 1] };
const WIDEST = 14;

const ROWS = { 3: ['Morning', 'Noon', 'Night'], 4: ['Morning', 'Noon', 'Evening', 'Night'] };

// Which pill goes where: rows are times of day, columns are days.
function schedule(rx) {
  const key = rx?.times?.toLowerCase();
  const day = !key ? null : /^\d-\d-\d$/.test(key) ? key.split('-').map(Number) : key === 'qid' || key === 'qds' || key === 'four times daily' ? [1, 1, 1, 1] : EVERY[key];
  const [, n, unit] = /^(\d+(?:\.\d+)?)\s*(day|week|month)/.exec(rx?.length ?? '') ?? [];
  const days = n ? Math.max(1, Math.round(n * DAYS[unit])) : null;
  return { day: day ?? null, days };
}

// Write a prescription line and see it become a pill for each day and time.
export default function useMediKiosk() {
  const [text, setText] = useState(SAMPLES[0][1]);
  const timer = useRef(0);
  const rx = useMemo(() => readLine(text), [text]);
  const { day, days } = useMemo(() => schedule(rx), [rx]);
  const cols = Math.min(WIDEST, Math.max(5, days ?? 7));
  const mode = !rx ? 'empty' : rx.status === 'stopped' ? 'stopped' : rx.status === 'if needed' ? 'one' : day ? 'plan' : 'empty';
  const shape = useMemo(() => ['pills', { day: day ?? [0, 0, 0], cols, days, mode }], [day, cols, days, mode]);

  const stop = () => clearTimeout(timer.current);
  const write = (t) => { stop(); setText(t); };

  // First time on screen: the line without an end date, then the complete one.
  const intro = () => {
    timer.current = setTimeout(() => {
      setText(SAMPLES[3][1]);
      timer.current = setTimeout(() => setText(SAMPLES[0][1]), 2800);
    }, 1500);
    return stop;
  };

  const note = !rx ? <><strong>No medicine found.</strong> It needs a name and a dose, like “Tab Amoxicillin 500mg”.</>
    : rx.stages ? <><strong>The dose changes part-way.</strong> The doctor sees every stage word for word, not just the first.</>
      : rx.status === 'stopped' ? <><strong>{rx.name} is marked as stopped.</strong> It stays on the record, so nobody restarts it by mistake.</>
        : rx.status === 'if needed' ? <><strong>{rx.name}, {rx.dose}, only if needed.</strong> It never becomes a daily dose.</>
          : <><strong>{rx.name}, {rx.dose}.</strong> {day ? '' : 'The paper doesn’t give clear times, so it says so. '}{days ? `For ${rx.length}.` : 'The paper doesn’t say for how long, so it leaves that blank for the doctor instead of guessing.'}{days > WIDEST ? ` The first ${WIDEST} days are shown.` : ''}</>;

  return {
    shape,
    intro,
    handles: mode === 'one' || mode === 'stopped' ? [] : ROWS[day?.length ?? 3].map((label) => ({ label, kind: 'side' })),
    describe: (key) => {
      if (mode === 'one') return { title: 'Only if needed', text: 'No fixed time.' };
      const [r, c] = key.split('-').map(Number);
      return { title: `Day ${c + 1}, ${ROWS[day.length][r].toLowerCase()}`, text: days ? `${rx.name}, ${rx.dose}.` : c ? 'Unknown. The paper doesn’t say when it ends.' : `${rx.name}, ${rx.dose}.` };
    },
    dock: (
      <>
        <label className="field">
          <span className="sr-only">Prescription line</span>
          <input type="text" value={text} maxLength={80} placeholder="Tab Amoxicillin 500mg 1-0-1 x 5 days" autoComplete="off" spellCheck="false" onChange={(e) => write(e.target.value)} />
        </label>
        <div className="chips" role="group" aria-label="Try an example">
          {SAMPLES.map(([name, t]) => <button key={name} aria-pressed={text === t} onClick={() => write(t)}>{name}</button>)}
        </div>
        <p className="dock-note two-lines" role="status">{note}</p>
        <p className="dock-fine">Made-up lines, read by MediKiosk’s own rules in your browser. Not medical advice.</p>
      </>
    ),
  };
}
