// One prescription line, read the way MediKiosk reads it (backend/ocr_parser.py). Leaves out its drug-name spelling fixes.
const STOPPED = /\b(?:stop(?:ped|ping)?|discontinu(?:e|ed|ing)|withhold|withheld|omit(?:ted)?|ceas(?:e|ed|ing)|cancel(?:led)?|off\s+(?:the\s+)?(?:tab|cap|drug|med)|no\s+longer|do\s+not\s+(?:take|continue)|deprescrib\w*)\b/i;
const IF_NEEDED = /\b(?:SOS|PRN|p\.r\.n|if\s+(?:needed|required|necessary|fever|pain)|when\s+(?:needed|required)|as\s+(?:needed|required)|only\s+if|in\s+case\s+of)\b/i;
const PREFIX = /^(?:start(?:ing|ed)?|stop(?:ping|ped)?|discontinu\w*|withhold\w*|withheld|continu(?:e|ing)|add(?:ing)?|giv(?:e|ing)|tak(?:e|ing)|prescrib(?:e|ed|ing)|prescription|patient|his|her|their|the|of|on|with|and|also|current(?:ly)?|regular|daily|instead|Tab|Cap|Inj|Syr|Tablet|Capsule|Ointment|Drops|I|am|is|was|he|she|they|we)\b[\s.:,-]*/i;
const MEDICINE = /(?:(?:Tab|Cap|Inj|Syr|Tablet|Capsule|Ointment|Drops|\d+[.)])\s*)?([A-Za-z0-9\-/]{3,}(?:\s+[A-Za-z0-9\-/]+){0,2})\s*:?\s+(\d+(?:\.\d+)?\s*(?:mg|g|mcg|ml|iu|units?|tsp|tbsp|teaspoons?|drops?))\b(?:\s*[:\-,]?\s*(?:\d+\/\d+|½|¼|¾|\d*\.?\d*)\s*(?:tab|cap|tsp|tbsp|drops?)s?\.?)?(?:\s*\([^)]{0,14}\))?(?:\s*(?:--|-|:|,|\()?\s*([0-1]-[0-1]-[0-1]|once daily|twice daily|thrice daily|four times daily|OD|BD|TDS|TID|QDS|QID|HS|STAT|bedtime|morning|night|SOS|after meals|before meals)\b)?(?:\s*(?:x|for)?\s*(\d+\s*days?))?/i;
const TIMES = [
  [/\b(?:at\s+)?bed\s*time\b|\bq\.?h\.?s\b/i, 'bedtime'],
  [/\bevery\s+night\b|\bat\s+night\b|\bnocte\b/i, 'night'],
  [/\bevery\s+morning\b|\bin\s+the\s+morning\b|\bon\s+(?:rising|waking)\b/i, 'morning'],
  [/\bempty\s+stomach\b|\bbefore\s+breakfast\b/i, 'before meals'],
  [/\bafter\s+meals?\b|\bpost[\s-]?prandial\b/i, 'after meals'],
  [/\bbefore\s+meals?\b|\bpre[\s-]?prandial\b/i, 'before meals'],
  [/\bfour\s+times\s+(?:a\s+)?day\b|\bqid\b/i, 'four times daily'],
  [/\bthrice\s+(?:a\s+)?day\b|\btid\b|\btds\b/i, 'thrice daily'],
  [/\btwice\s+(?:a\s+)?day\b|\bbid\b|\bbd\b/i, 'twice daily'],
  [/\bonce\s+(?:a\s+)?day\b|\bonce\s+daily\b|\bod\b/i, 'once daily'],
  [/\balternate\s+days?\b/i, 'alternate days'],
  [/\bonce\s+(?:a\s+)?week(?:ly)?\b/i, 'once weekly'],
  [/\bsos\b|\bp\.?r\.?n\.?\b|\bif\s+needed\b/i, 'SOS'],
  [/\bstat\b/i, 'STAT'],
];
const LENGTH = /(?:\bx\b|\bfor\b|×)?\s*(\d+(?:\.\d+)?)\s*(days?|d\b|weeks?|wks?|w\b|months?|mons?|m\b|\/7|\/52)/i;
const FIXES = [ // slips that scanning makes
  [/\b1-O-1\b/gi, '1-0-1'], [/\b1-O-O\b/gi, '1-0-0'], [/\bO-O-1\b/gi, '0-0-1'], [/\bO-1-O\b/gi, '0-1-0'], [/(\d+)O\s*mg\b/gi, '$10mg'], [/(\d+)O\s*g\b/gi, '$10g'],
  [/\brnmg\b/gi, 'mg'], [/\bhid\b/gi, 'tid'], [/\bfab\b/gi, 'tab'], [/\(\s*td\s*\)/gi, '(tid)'], [/(\d+)\s*mi\b/gi, '$1ml'],
  [/\bT\.D\.S\b/gi, 'TDS'], [/\bB\.D\b/gi, 'BD'], [/\bO\.D\b/gi, 'OD'], [/\bTab\.\s*/gi, 'Tab '], [/\bCap\.\s*/gi, 'Cap '], [/\bInj\.\s*/gi, 'Inj '],
];

function lengthOf(line) {
  const m = LENGTH.exec(line);
  if (!m) return null;
  const n = m[1].includes('.') ? m[1].replace(/0+$/, '').replace(/\.$/, '') : m[1];
  const raw = m[2].toLowerCase();
  const unit = raw === '/7' || raw[0] === 'd' ? 'days' : raw === '/52' || raw[0] === 'w' ? 'weeks' : 'months';
  return `${n} ${n === '1' ? unit.slice(0, -1) : unit}`;
}

function nameOf(raw) {
  let name = raw.trim().replace(/^\d+[.)]\s*/, '');
  for (let i = 0; i < 6; i++) name = name.replace(PREFIX, '').trim();
  name = name.replace(/^[ .:,-]+|[ .:,-]+$/g, '');
  return name === name.toLowerCase() ? name.charAt(0).toUpperCase() + name.slice(1) : name;
}

export function readLine(text) {
  const line = FIXES.reduce((t, [from, to]) => t.replace(from, to), text);
  const m = MEDICINE.exec(line);
  if (!m) return null;
  const stages = line.split(/\bthen\b/i).map((s) => s.trim()).filter(Boolean);
  const tapers = stages.length > 1 && stages.filter((s) => /\d/.test(s)).length > 1;
  return {
    name: nameOf(m[1]),
    dose: m[2].trim(),
    // never invented: if the paper doesn't say, the record says so
    times: tapers ? null : m[3]?.trim() ?? TIMES.find(([p]) => p.test(line))?.[1] ?? null,
    length: tapers ? null : m[4]?.trim() ?? lengthOf(line),
    stages: tapers ? stages.length : 0,
    status: STOPPED.test(line) ? 'stopped' : IF_NEEDED.test(line) ? 'if needed' : 'active',
  };
}
