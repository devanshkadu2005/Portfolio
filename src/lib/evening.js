// Pune Pocket's evening planner (api/pocket: geo.py, planner.py, outing.py), for places the group has already picked.
// Times are minutes after midnight. Travel is estimated from distance, as in the app until real times are collected.
const HOME = [18.4636, 73.8682];
export const PLACES = {
  'FC Road': { at: [18.5236, 73.841], stay: 60 },
  'Shaniwar Wada': { at: [18.5195, 73.8553], stay: 60 },
  'Saras Baug': { at: [18.5003, 73.8524], stay: 45 },
  'Koregaon Park': { at: [18.5362, 73.893], stay: 60 },
};
export const START = 18 * 60;
export const BUFFER = 15; // be back this long before curfew
const DETOUR = 1.4; // straight line to road
const KMPH = 20; // a cab, the cheapest ride for four
const PICKUP = 5;
const SLOW_NIGHT = 1.2; // the way back is planned for a bad night
const WALK_KMPH = 4.5;

const rad = (d) => (d * Math.PI) / 180;
const roadKm = (a, b) => {
  const h = Math.sin(rad(b[0] - a[0]) / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(rad(b[1] - a[1]) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h)) * DETOUR;
};
const minutes = (a, b) => {
  const km = roadKm(a, b);
  const ride = (km / KMPH) * 60 + PICKUP;
  const walk = (km / WALK_KMPH) * 60;
  const most = Math.min(ride, km <= 1 ? walk : Infinity) * 1.25 + 5; // walking is free, so take it if it isn't much slower
  const best = km <= 1 && walk <= most ? walk : ride;
  return Math.round(best * 10) / 10;
};
const orders = (items) => (items.length < 2 ? [items] : items.flatMap((x, i) => orders([...items.slice(0, i), ...items.slice(i + 1)]).map((rest) => [x, ...rest])));

export function planEvening(names, curfew) {
  const deadline = curfew - BUFFER;
  const routes = orders(names).map((order) => {
    let t = START;
    let from = HOME;
    const stops = order.map((name) => {
      const arrive = t + minutes(from, PLACES[name].at);
      t = arrive + PLACES[name].stay;
      from = PLACES[name].at;
      return { name, arrive, leave: t };
    });
    const back = minutes(from, HOME) * SLOW_NIGHT;
    return { stops, back, home: t + back, leaveBy: deadline - back };
  });
  const best = routes.reduce((a, b) => (b.home < a.home ? b : a));
  return { ...best, fits: best.home <= deadline };
}
export const clock = (m) => `${Math.floor(m / 60) % 24}:${String(Math.floor(m) % 60).padStart(2, '0')}`;
