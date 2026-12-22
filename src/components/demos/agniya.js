import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createKeys } from '../../lib/paillier';

const hex = (n, len) => n.toString(16).padStart(128, '0').slice(0, len);
const clamp = (v) => Math.min(100, Math.max(0, Math.round(v)));

// Real Paillier on four numbers: the "server" multiplies ciphertexts, the browser decrypts the sum.
export default function useAgniya() {
  const [keys, setKeys] = useState(null);
  const [values, setValues] = useState([42, 17, 88, 30]);
  const [server, setServer] = useState(false);
  const timer = useRef(0);

  useEffect(() => { setKeys(createKeys()); }, []);

  const result = useMemo(() => {
    if (!keys) return null;
    const ciphers = values.map(keys.encrypt);
    const product = keys.add(ciphers);
    return { ciphers: ciphers.map((c) => hex(c, 6)), product: hex(product, 14), sum: keys.decrypt(product) };
  }, [keys, values]);

  const shape = useMemo(() => (server ? ['sealed'] : ['columns', { values }]), [server, values]);

  const stop = () => clearTimeout(timer.current);
  const look = (asServer) => { stop(); setServer(asServer); };

  // First time on screen: show the sealed numbers, then open them.
  const intro = () => {
    setServer(true);
    timer.current = setTimeout(() => setServer(false), 2600);
    return stop;
  };

  return {
    shape,
    intro,
    // one label per column: a handle you drag, or the sealed number the server gets
    handles: values.map((v, i) => (server ? { label: `${result?.ciphers[i]}…`, kind: 'sealed' } : { value: v })),
    setValue: (i, v) => setValues((old) => old.map((x, k) => (k === i ? clamp(v) : x))),
    dock: (
      <>
        <div className="dock-row">
          <div className="switch" role="group" aria-label="Whose view">
            <span className={`switch-pill${server ? ' right' : ''}`} aria-hidden="true" />
            <button aria-pressed={!server} onClick={() => look(false)}>What you see</button>
            <button aria-pressed={server} onClick={() => look(true)}>What the server sees</button>
          </div>
          <p className="readout">
            <span>Sum</span>
            {server ? <code>{result?.product}…</code> : <output aria-label="Sum">{result ? String(result.sum) : ''}</output>}
          </p>
        </div>
        <p className="dock-note">
          {server
            ? 'The same four numbers, sealed. The server adds them up without opening one.'
            : 'Drag a number up or down. The server adds the sealed versions, and only you can open the answer.'}
        </p>
        <p className="dock-fine">Real Paillier encryption with a small 256-bit key. Both sides run in your browser here. AGNIYA uses 2048 bits.</p>
      </>
    ),
  };
}
