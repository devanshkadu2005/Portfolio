import React, { useMemo, useRef, useState } from 'react';

const NAMES = {
  CHEST: 'Chest', FRONT_DELTS: 'Front delts', SIDE_DELTS: 'Side delts', REAR_DELTS: 'Rear delts', TRAPS: 'Traps', LATS: 'Lats', LOWER_BACK: 'Lower back',
  BICEPS: 'Biceps', TRICEPS: 'Triceps', FOREARMS: 'Forearms', ABS: 'Abs', GLUTES: 'Glutes', QUADS: 'Quads', HAMSTRINGS: 'Hamstrings', CALVES: 'Calves',
};
const ALL = Object.keys(NAMES);
// exercise -> muscles, from the app's starter routine (GymPresets.kt)
const EXERCISES = {
  Dips: ['CHEST', 'TRICEPS', 'FRONT_DELTS'],
  'Shoulder press': ['FRONT_DELTS', 'SIDE_DELTS', 'TRICEPS'],
  'Barbell rows': ['LATS', 'REAR_DELTS', 'BICEPS', 'LOWER_BACK'],
  'Hammer curls': ['BICEPS', 'FOREARMS'],
  Shrugs: ['TRAPS'],
  Crunches: ['ABS'],
  Squats: ['QUADS', 'GLUTES', 'LOWER_BACK'],
  'Hamstring curls': ['HAMSTRINGS'],
  'Calf raises': ['CALVES'],
};
const list = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

// Log sets and the body shows what you trained. Shading works as in the app: a muscle's sets against the busiest one's.
export default function useCadence() {
  const [sets, setSets] = useState({ Dips: 2, 'Barbell rows': 1 });
  const timer = useRef(0);
  const { load, count } = useMemo(() => {
    const byMuscle = {};
    Object.entries(sets).forEach(([name, n]) => EXERCISES[name].forEach((m) => { byMuscle[m] = (byMuscle[m] ?? 0) + n; }));
    return { load: byMuscle, count: Object.values(sets).reduce((a, b) => a + b, 0) };
  }, [sets]);
  const shape = useMemo(() => ['body', { load }], [load]);
  const missed = ALL.filter((m) => !load[m]);

  const stop = () => clearInterval(timer.current);
  const add = (name) => setSets((s) => ({ ...s, [name]: (s[name] ?? 0) + 1 }));

  // First time on screen: a short workout, set by set.
  const intro = () => {
    const plan = ['Dips', 'Dips', 'Barbell rows', 'Hammer curls'];
    setSets({});
    timer.current = setInterval(() => { add(plan.shift()); if (!plan.length) stop(); }, 750);
    return stop;
  };

  return {
    shape,
    intro,
    describe: (muscle) => {
      if (!NAMES[muscle]) return null;
      const from = Object.keys(sets).filter((name) => EXERCISES[name].includes(muscle));
      const n = load[muscle];
      return { title: NAMES[muscle], text: n ? `${n} ${n === 1 ? 'set' : 'sets'}, from ${list(from).toLowerCase()}.` : 'Not trained yet.' };
    },
    dock: (
      <>
        <div className="dock-row">
          <p className="readout" role="status"><strong>{ALL.length - missed.length}</strong><span>of {ALL.length} muscle groups trained in {count} {count === 1 ? 'set' : 'sets'}</span></p>
          <button className="plain" disabled={!count} onClick={() => { stop(); setSets({}); }}>Start over</button>
        </div>
        <div className="chips" role="group" aria-label="Log a set">
          {Object.keys(EXERCISES).map((name) => (
            <button key={name} className={sets[name] ? 'has' : ''} aria-label={`Log a set of ${name.toLowerCase()}, ${sets[name] ?? 0} so far`} onClick={() => { stop(); add(name); }}>
              {name}{sets[name] ? <b>{sets[name]}</b> : null}
            </button>
          ))}
        </div>
        <p className="dock-note">
          Press an exercise to log a set. Spin the body to see the back.{' '}
          {missed.length === 0 ? <strong>Nothing missed.</strong> : missed.length <= 5 ? <strong>Still missing: {list(missed.map((m) => NAMES[m].toLowerCase()))}.</strong> : null}
        </p>
      </>
    ),
  };
}
