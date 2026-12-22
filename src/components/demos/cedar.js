import React, { useMemo, useRef, useState } from 'react';
import { analyse } from '../../lib/policies';
import Slider from './Slider';

const MAX = 10;
const START = ['permit', 'permit', 'permit', 'forbid', 'permit', 'permit', 'permit', 'permit', 'forbid', 'permit'];
const comma = (n) => n.toLocaleString('en-US');
const list = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);
const rules = (items) => `${items.length === 1 ? 'Rule' : 'Rules'} ${list(items)}`;

const verdict = (power) => {
  const top = Math.max(...power);
  const who = power.flatMap((p, i) => (p === top ? [i + 1] : []));
  const share = top < 0.01 ? 'under 1%' : top > 0.99 && top < 1 ? 'over 99%' : `${Math.round(top * 100)}%`;
  if (power.length === 1) return `One rule decides ${share} of outcomes.`;
  if (who.length === power.length) return `${power.length === 2 ? 'Both' : `All ${power.length}`} rules matter equally: each decides ${share} of outcomes.`;
  return who.length === 1 ? `Rule ${who[0]} matters most: it decides ${share} of outcomes.` : `${rules(who)} matter most: each decides ${share} of outcomes.`;
};

export default function useCedar() {
  const [n, setN] = useState(MAX);
  const [kinds, setKinds] = useState(START);
  const timer = useRef(0);
  const result = useMemo(() => analyse(kinds.slice(0, n)), [kinds, n]);
  const shape = useMemo(() => ['lattice', { decisions: result.decisions }], [result]);

  const stop = () => clearInterval(timer.current);
  const flip = (i) => { stop(); setKinds((k) => k.map((v, j) => (j === i ? (v === 'permit' ? 'forbid' : 'permit') : v))); };

  // First time on screen: add the rules one by one, so the doubling is something you see.
  const intro = () => {
    let at = 1;
    setN(at);
    timer.current = setInterval(() => { at += 1; setN(at); if (at === MAX) stop(); }, 420);
    return stop;
  };

  // What one block stands for.
  const describe = (i) => {
    if (i < 0 || i >= result.total) return null;
    const on = kinds.slice(0, n).flatMap((kind, k) => (i & (1 << k) ? [{ kind, k: k + 1 }] : []));
    const forbids = on.filter((r) => r.kind === 'forbid').map((r) => r.k);
    if (!on.length) return { title: 'Denied', text: 'No rules are on, so nothing permits it.' };
    const text = `${rules(on.map((r) => r.k))} on.`;
    if (forbids.length) return { title: 'Denied', text: `${text} ${rules(forbids)} ${forbids.length > 1 ? 'forbid' : 'forbids'} it.` };
    return { title: 'Allowed', text: `${text} None of them forbids it.` };
  };

  return {
    shape,
    intro,
    describe,
    dock: (
      <>
        <div className="dock-row">
          <div className="dock-slide">
            <p className="readout"><strong>{comma(result.total)}</strong><span>combinations of {n} {n === 1 ? 'rule' : 'rules'}</span></p>
            <Slider label="Number of rules" min={1} max={MAX} value={n} text={`${n} rules, ${result.total} combinations`} onChange={(v) => { stop(); setN(v); }} />
          </div>
          <div className="power" role="group" aria-label="Rules: press one to switch it between permit and forbid">
            {kinds.map((kind, i) => (
              <button key={i} disabled={i >= n} className={kind} onClick={() => flip(i)}
                aria-label={`Rule ${i + 1}, ${kind}${i < n ? `, decides ${Math.round(result.power[i] * 100)}% of outcomes` : ''}`}>
                <i style={{ height: `${i < n ? Math.max(4, result.power[i] * 100) : 0}%` }} />
                <span>{i + 1}</span>
              </button>
            ))}
          </div>
        </div>
        <p className="legend">
          <span className="allow">{comma(result.allowed)} allowed</span>
          <span className="deny">{comma(result.total - result.allowed)} denied</span>
        </p>
        <p className="dock-note"><strong>{verdict(result.power)}</strong> Point at or tap a block to read that combination. Press a numbered bar to switch it between permit (blue) and forbid (cream).</p>
      </>
    ),
  };
}
