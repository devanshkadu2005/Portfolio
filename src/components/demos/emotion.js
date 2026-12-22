import React, { useMemo, useRef, useState } from 'react';
import DATA from '../../data/emotions.json';

const cap = (s) => s[0].toUpperCase() + s.slice(1);
const FULL = (s) => DATA.sentences[s].scores.length - 1;

// Every score here came out of the project's trained models: one run per combination of words, saved in advance.
export default function useEmotion() {
  const [at, setAt] = useState(0);
  const [mask, setMask] = useState(FULL(0)); // bit i = word i is kept
  const timer = useRef(0);
  const { words, scores } = DATA.sentences[at];
  const values = scores[mask];
  const top = mask ? values.indexOf(Math.max(...values)) : -1;
  const first = scores[FULL(at)];
  const before = first.indexOf(Math.max(...first));
  const gone = words.filter((w, i) => !(mask & (1 << i))).length;
  const shape = useMemo(() => ['bars', { values, top }], [values, top]);

  const stop = () => clearInterval(timer.current);
  const next = () => { const s = (at + 1) % DATA.sentences.length; stop(); setAt(s); setMask(FULL(s)); };

  // First time on screen: drop one word, then put it back.
  const intro = () => {
    const last = 1 << (DATA.sentences[0].words.length - 1);
    const steps = [() => setMask(FULL(0) - last), () => {}, () => setMask(FULL(0))];
    timer.current = setInterval(() => { steps.shift()(); if (!steps.length) stop(); }, 1300);
    return stop;
  };

  return {
    shape,
    intro,
    handles: DATA.emotions.map((name, i) => ({ label: <><span>{cap(name)}</span>{values[i]}%</>, kind: i === top ? 'bar top' : 'bar' })),
    dock: (
      <>
        <div className="words" role="group" aria-label="Sentence: press a word to remove it or put it back">
          {words.map((w, i) => <button key={`${at}-${i}`} aria-pressed={Boolean(mask & (1 << i))} onClick={() => { stop(); setMask((m) => m ^ (1 << i)); }}>{w}</button>)}
        </div>
        <p className="dock-note" role="status">
          {top < 0 ? <strong>No words left to read.</strong>
            : mask === FULL(at) ? <><strong>It reads this as {DATA.emotions[top]}.</strong> Press a word to take it out.</>
              : top !== before ? <><strong>Now it says {DATA.emotions[top]}, not {DATA.emotions[before]}.</strong> {gone === 1 ? 'That word' : 'Those words'} made the difference.</>
                : <><strong>Still {DATA.emotions[top]}.</strong> Try taking out another word.</>}
        </p>
        <button className="plain" onClick={next}>Try another sentence</button>
        <p className="dock-fine">Real answers from the trained models, saved in advance for every combination of these words.</p>
      </>
    ),
  };
}
