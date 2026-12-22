import React, { useMemo, useRef, useState } from 'react';
import { NEEDED, score } from '../../lib/matcher';
import Slider from './Slider';

const FOUND = { text: 'Black Milton bottle with a football sticker', place: 'Central library' };
const CLUES = ['black', 'Milton', 'football sticker', 'red', 'dented lid']; // the last two are wrong on purpose
const PARTS = ['details', 'date', 'place'];
const list = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

// One found bottle, one lost bottle. Describe yours, and the real score decides whether they are the same.
export default function useLostFound() {
  const [clues, setClues] = useState(['football sticker']);
  const [place, setPlace] = useState(true);
  const [days, setDays] = useState(2);
  const timer = useRef(0);
  const { parts, total } = useMemo(() => score({ text: `bottle ${clues.join(' ')}`, place: place ? 'library' : '' }, FOUND, days, 'Water Bottle'), [clues, place, days]);
  const matched = total >= NEEDED;
  const near = Math.min(1, total / NEEDED);
  const wrong = clues.filter((c) => !FOUND.text.toLowerCase().includes(c.toLowerCase()));
  const shape = useMemo(() => ['bottles', { matched, near }], [matched, near]);

  const stop = () => clearInterval(timer.current);
  const toggle = (c) => { stop(); setClues((all) => (all.includes(c) ? all.filter((x) => x !== c) : [...all, c])); };

  // First time on screen: the right place and day aren't enough, then one real clue settles it.
  const intro = () => {
    const steps = [() => setPlace(true), () => setDays(2), () => {}, () => setClues(['football sticker'])];
    setClues([]); setPlace(false); setDays(20);
    timer.current = setInterval(() => { steps.shift()?.(); if (!steps.length) stop(); }, 850);
    return stop;
  };

  return {
    shape,
    intro,
    handles: matched ? [{ label: 'Same bottle' }] : [{ label: 'You lost' }, { label: 'Someone found' }],
    dock: (
      <>
        <div className="dock-row">
          <p className="readout" role="status"><strong>{total}</strong><span>of 100. {matched ? 'It’s a match, so both people are told.' : `It takes ${NEEDED} to match.`}</span></p>
          <div className="meter" aria-hidden="true">
            {PARTS.map((key) => <i key={key} style={{ width: `${parts[key]}%` }} />)}
            <b style={{ left: `${NEEDED}%` }} />
          </div>
        </div>
        <div className="chips" role="group" aria-label="What you remember about your bottle">
          {CLUES.map((c) => <button key={c} aria-pressed={clues.includes(c)} onClick={() => toggle(c)}>{c}</button>)}
          <button aria-pressed={place} onClick={() => { stop(); setPlace((p) => !p); }}>in the library</button>
        </div>
        <div className="dock-slide">
          <Slider label="Days between losing and finding" min={0} max={20} value={days} text={`${days} days apart`} onChange={(v) => { stop(); setDays(v); }} />
          <p className="slide-ends"><span>Lost and found {days === 0 ? 'the same day' : `${days} ${days === 1 ? 'day' : 'days'} apart`}</span></p>
        </div>
        <p className="dock-note two-lines">
          Someone handed in a black Milton bottle with a football sticker, at the central library.{' '}
          {parts.details === 0
            ? <strong>The right place and day aren’t enough. It needs a detail that fits.</strong>
            : wrong.length ? <strong>“{list(wrong)}” doesn’t fit, so it adds nothing.</strong> : 'Pick what you remember about yours.'}
        </p>
      </>
    ),
  };
}
