import React, { useMemo, useRef, useState } from 'react';
import { NEEDED, score } from '../../lib/matcher';
import Slider from './Slider';

const FOUND = { text: 'Black Milton bottle with a football sticker', place: 'Central library' };
const WORDS = ['black', 'Milton', 'bottle', 'football', 'sticker'];
const PARTS = [['category', 'Same category'], ['words', 'Shared words'], ['date', 'Date'], ['place', 'Place']];

// One found bottle, one lost bottle. Describe yours, and the real score decides whether they are the same.
export default function useLostFound() {
  const [words, setWords] = useState(['bottle', 'sticker']);
  const [place, setPlace] = useState(true);
  const [days, setDays] = useState(2);
  const timer = useRef(0);
  const { parts, total } = useMemo(() => score({ text: words.join(' '), place: place ? 'library' : '' }, FOUND, days), [words, place, days]);
  const matched = total >= NEEDED;
  const near = Math.min(1, (total - 40) / (NEEDED - 40));
  const shape = useMemo(() => ['bottles', { matched, near }], [matched, near]);

  const stop = () => clearInterval(timer.current);
  const toggle = (w) => { stop(); setWords((all) => (all.includes(w) ? all.filter((x) => x !== w) : [...all, w])); };

  // First time on screen: start as strangers, then let the clues bring them together.
  const intro = () => {
    const steps = [() => setPlace(true), () => setDays(9), () => setWords(['bottle', 'sticker']), () => setDays(2)];
    setWords([]); setPlace(false); setDays(20);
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
          <p className="readout" role="status"><strong>{total}</strong><span>of 110. {matched ? 'It’s a match, so both people are told.' : `Not a match until ${NEEDED}.`}</span></p>
          <div className="meter" aria-hidden="true">
            {PARTS.map(([key]) => <i key={key} className={key} style={{ width: `${(parts[key] / 110) * 100}%` }} />)}
            <b style={{ left: `${(NEEDED / 110) * 100}%` }} />
          </div>
        </div>
        <div className="chips" role="group" aria-label="What you remember about your bottle">
          {WORDS.map((w) => <button key={w} aria-pressed={words.includes(w)} onClick={() => toggle(w)}>{w}</button>)}
          <button aria-pressed={place} onClick={() => { stop(); setPlace((p) => !p); }}>in the library</button>
        </div>
        <div className="dock-slide">
          <Slider label="Days between losing and finding" min={0} max={20} value={days} text={`${days} days apart`} onChange={(v) => { stop(); setDays(v); }} />
          <p className="slide-ends"><span>Lost and found {days === 0 ? 'the same day' : `${days} ${days === 1 ? 'day' : 'days'} apart`}</span></p>
        </div>
        <p className="dock-note">Someone handed in a black Milton bottle with a football sticker, at the central library. Pick what you remember about yours.</p>
      </>
    ),
  };
}
