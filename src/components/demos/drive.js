import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ENTRIES, FILES, createIndex, wordsOf } from '../../lib/mitra';

const WORDS = ['Goa', 'invoice', 'exam', 'passport'];
const list = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

// Search your files, on your device or on the server, and compare what the server gets out of it.
export default function useDrive() {
  const [{ word, onServer, seen }, setSearch] = useState({ word: 'Goa', onServer: false, seen: {} });
  const [index, setIndex] = useState(null);
  const [hits, setHits] = useState([]); // entries the server handed over for this search
  const timer = useRef(0);

  useEffect(() => { createIndex().then(setIndex).catch(() => {}); }, []);
  useEffect(() => {
    let old = false;
    if (!index || !onServer) setHits([]);
    else index.search(word.toLowerCase()).then((found) => { if (!old) setHits(found); });
    return () => { old = true; };
  }, [index, word, onServer]);

  const found = useMemo(() => FILES.flatMap(([, text], i) => (wordsOf(text).includes(word.toLowerCase()) ? [i] : [])), [word]);
  const shape = useMemo(() => ['drive', { files: FILES.map(([, text]) => wordsOf(text)), word: word.toLowerCase(), found, onServer, entries: ENTRIES.length, hits }], [word, found, onServer, hits]);

  const stop = () => clearTimeout(timer.current);
  const search = (next) => setSearch((s) => {
    const to = { ...s, ...next };
    return to.onServer ? { ...to, seen: { ...s.seen, [to.word]: (s.seen[to.word] ?? 0) + 1 } } : to;
  });
  const press = (next) => { stop(); search(next); };

  // First time on screen: the same search in the leaky way, then back to the safe one.
  const intro = () => {
    timer.current = setTimeout(() => {
      search({ onServer: true });
      timer.current = setTimeout(() => search({ onServer: false }), 3200);
    }, 1500);
    return stop;
  };

  return {
    shape,
    intro,
    handles: [{ label: 'Your device' }, { label: 'The server' }],
    describe: (key) => {
      const i = Number(key.slice(1));
      if (key[0] === 'f') return { title: FILES[i][0], text: FILES[i][1] };
      if (key[0] === 'b') return { title: 'A sealed file', text: 'Every small file is rounded up to 4 KiB, so they all look the same.' };
      return hits.includes(i)
        ? { title: 'Part of this search', text: `Entry ${index.stored[i].slice(0, 8)}…, number ${i + 1} to arrive. The word stays hidden.` }
        : { title: 'A sealed search entry', text: `${index ? `${index.stored[i].slice(0, 8)}…` : ''} It says nothing until someone searches.` };
    },
    dock: (
      <>
        <div className="dock-row">
          <div className="chips" role="group" aria-label="Search your files for">
            {WORDS.map((w) => <button key={w} aria-pressed={w === word} onClick={() => press({ word: w })}>{w}</button>)}
          </div>
          <div className="switch" role="group" aria-label="Where the search runs">
            <span className={`switch-pill${onServer ? ' right' : ''}`} aria-hidden="true" />
            <button aria-pressed={!onServer} onClick={() => press({ onServer: false })}>Search here</button>
            <button aria-pressed={onServer} onClick={() => press({ onServer: true })}>Search on server</button>
          </div>
        </div>
        <div role="status">
          <p className="dock-note"><strong>You find</strong> {list(found.map((i) => FILES[i][0]))}.</p>
          <p className="dock-note">
            <strong>The server learns</strong>{' '}
            {onServer
              ? `that ${hits.length} entries match and when each one arrived. ${seen[word] > 1 ? 'It can also tell you’ve made this search before.' : 'Search for the same word again and it can tell.'}`
              : 'nothing. Your device keeps its own encrypted list of words.'}
          </p>
        </div>
        <p className="dock-fine">Made-up files. The search entries are real, made in your browser with the project’s method and HMAC in place of BLAKE3.</p>
      </>
    ),
  };
}
