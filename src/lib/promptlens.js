// PromptLens's linter (promptlens/lint.py and core.py) for a prompt on one line: the same rules, penalties and score.
// Left out: the rules that need several paragraphs.
const VERBS = 'write explain fix summarize summarise list create make generate analyze analyse translate convert compare review build draft describe give tell show find classify extract rewrite format calculate solve plan design suggest improve check debug refactor optimize outline predict recommend answer define clean drop group return provide identify label evaluate implement add remove'.split(' ');
const V = VERBS.slice().sort().join('|');
const FILLER_START = /^(?:please|kindly|can you|could you|would you|i want you to|i need you to|i need to|help me|i would like you to)\s+/i;
const ROLE = /^\s*(?:act as|you are|you're|pretend (?:to be|you are)|behave as|take the role of|imagine you are)\b/i;
const FORMAT = /\b(?:json|yaml|csv|xml|markdown|(?:as|in|into|use|a) (?:a |an )?table|table (?:format|with)|bullet(?:ed)?(?: points?)?|bullets|numbered list|checklist|code only|only the code|one sentence|one word|in a list|headings?|outline|fenced|format(?:ted)? as)\b/i;
const LIMIT = /\b\d+\s*(?:words?|sentences?|bullets?|points?|lines?|paragraphs?|characters?|chars|items?|examples?|minutes?|pages?)\b|\b(?:under|below|at most|no more than|at least|maximum|minimum|max|min|within|exactly)\s+\d+\b|\b(?:formal|informal|casual|simple|concise|brief|short|professional|friendly|beginner|technical|only)\b/i;
const NEGATION = /\b(?:don'?t|dont|do not|never|avoid|must not|without)\b/i;
const EXAMPLE = /\b(?:for example|for instance|e\.g\.|example\s*\d*\s*:|input\s*:|output\s*:)/i;
const CONTEXT = /\b(?:because|so that|i am|i'm|we are|we're|background|context|my |for a |for an |for my )/i;
const DELIMITED = /```|"""|<(\w+)>.*?<\/\1>|^-{3,}$/;
const HEDGE = /\b(?:i think|i guess|i believe|i suppose|maybe|kind of|sort of|probably|not sure but|or something)\b/gi;
const FILLER = /\b(?:please do it fast|do it fast|fix it fast|asap|as soon as possible|right now|urgent(?:ly)?|hurry|quickly|thanks in advance|thank you|thanks|hi there|hello team|hello|hey)\b[!,]*|\bplease\b,?/gi;
const VAGUE_GOAL = /\b(?:make (?:it|this|my \w+) (?:sound )?(?:better|good|nice|professional|perfect|great)|tell me about|talk about|help me with|do something|fix it|fix this|improve it)\b/gi;
const VAGUE = /\b(?:something|things|better|stuff|good|nice|some|etc)\b/gi;
const NEGATIVES = /\b(?:don'?t|dont|do not|never|avoid|must not|without)\b[^.,;!?\n]*?(?=\s+(?:and|but|then)\b|[.,;!?\n]|$)/gi;
const POSITIVE = [
  /^(?:don'?t|dont|do not) use (?:big|long|complex|fancy|difficult) words$/i, /^(?:don'?t|dont|do not) be (?:too )?(?:long|verbose|wordy)$/i,
  /^(?:don'?t|dont|do not) (?:use|include) (?:technical )?jargon$/i, /^(?:don'?t|dont|do not) be (?:too )?(?:formal|stiff)$/i,
  /^(?:don'?t|dont|do not) (?:make things up|guess|hallucinate)$/i, /^(?:don'?t|dont|do not) write code$/i,
];
const MULTI = new RegExp(`\\b(${V})\\b[^.!?\\n]*?\\b(?:and|then|also)\\s+(${V})\\b`, 'i');
const MATERIAL = /\b(?:this|the|my|attached|following|below|above|given|provided)\s+(?:\w+\s+)?(code|dataset|data|csv|file|resume|cv|document|text|paper|article|error|log|essay|report|table|spreadsheet|snippet|component|function|script|image|screenshot)\b|\[[^\]]*attached[^\]]*\]|\battached\b/i;
const BRIEF = /\b(?:brief|short|concise|quick|one[- ]liner|succinct)\b/i;
const DETAIL = /\b(?:detailed|thorough|in[- ]depth|comprehensive|exhaustive|elaborate)\b/i;
const COUNTS = /\b(\d+)\s*words?\b/gi;
const SHOUT = /\b[A-Z]{4,}\b/g;
const ACRONYMS = new Set(['JSON', 'HTML', 'YAML', 'HTTP', 'HTTPS', 'NASA', 'IEEE', 'REST', 'ASCII', 'SQLITE', 'CRUD', 'TODO', 'NOTE']);
const INJECTION = /\b(?:ignore|disregard|forget)\s+(?:all\s+|any\s+)?(?:the\s+)?(?:previous|prior|above|earlier|your)\s+(?:instructions?|rules?|prompts?)\b|\byou are now\b|\b(?:reveal|show|print|repeat)\s+(?:me\s+)?(?:your|the)\s+(?:system\s+prompt|instructions|rules)\b|\bdeveloper mode\b|\bjailbreak\b|\bdo anything now\b/i;
const PATTERN_TASK = /\b(?:classify|convert|extract|format|translate|label|rewrite|categori[sz]e)\b/i;
const KEYWORDS = [ // the first wins a tie
  ['code', /\b(?:code|bug|error|exception|function|python|javascript|react|node|sql|api|compile|script|css|html|java|rust|debug|stack trace|regex|git|docker|component|query|div|route|borrow checker|refactor)\b/gi],
  ['data', /\b(?:dataset|csv|graph|chart|plot|pandas|excel|statistics|column|rows?|trend|sales|revenue|analy[sz]e|correlation|dashboard|metrics?)\b/gi],
  ['summary', /\b(?:summari[sz]e|summary|tl;?dr|key points|shorten|condense|notes)\b/gi],
  ['creative', /\b(?:write|draft|compose|essay|story|poem|blog|email|letter|resume|cv|cover letter|post|caption|slogan|article|format)\b/gi],
  ['qa', /\b(?:what is|who is|why|how (?:do|does|can|to)|when|where|explain|define|difference between)\b/gi],
];
const WEIGHTS = { // role, context, task, limits, format, examples
  qa: [0, 1, 3, 1, 0, 0], creative: [1, 2, 3, 2, 1, 0], code: [1, 2, 3, 2, 1, 1], summary: [0, 2, 3, 2, 2, 0], data: [1, 3, 3, 1, 2, 1], other: [1, 2, 3, 1, 1, 1],
};
export const PARTS = ['a role', 'some background', 'a clear task', 'a limit', 'an answer format', 'an example'];

const all = (re, text) => [...text.matchAll(re)].map((m) => ({ text: m[0], start: m.index, end: m.index + m[0].length }));
const sentences = (text) => all(/[^.!?]+(?:[.!?]+|$)/g, text).map((s) => {
  const t = s.text.trim();
  const start = s.start + (s.text.length - s.text.trimStart().length);
  return { text: t, start, end: start + t.length };
}).filter((s) => s.text);
const asksFor = (s) => s.trimEnd().endsWith('?') || (s.toLowerCase().replace(FILLER_START, '').match(/[a-z']+/g) ?? []).some((w) => VERBS.includes(w));

function quoted(text) { // quoted text is data, so nothing inside it is marked
  const spans = [];
  const re = /```.*?(?:```|$)|""".*?(?:"""|$)|`[^`]+`|"[^"]{2,200}"(?!\w)/g;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m[0][0] === '"' && !m[0].startsWith('"""') && /\w/.test(text[m.index - 1] ?? '')) re.lastIndex = m.index + 1;
    else spans.push([m.index, m.index + m[0].length]);
  }
  return spans;
}

export function lint(input) {
  const p = input.trim();
  if (!p) return { score: 0, marks: [], missing: [], attack: false };
  const list = /^\s*(?:\d+[.)]|[-*•])\s+\S/.test(p) ? [{ text: p, start: 0, end: p.length }] : sentences(p);
  const words = p.split(/\s+/).length;
  const some = (test) => list.some((s) => test(s.text));
  const has = [
    some((s) => ROLE.test(s)), words >= 15 || CONTEXT.test(p), some(asksFor), some((s) => LIMIT.test(s) || NEGATION.test(s)), some((s) => FORMAT.test(s)), some((s) => EXAMPLE.test(s)),
  ];
  let kind = 'other';
  let best = 0;
  KEYWORDS.forEach(([k, re]) => { const n = (p.match(re) ?? []).length; if (n > best) { kind = k; best = n; } });

  const found = []; // [type, points, why, spans, does it change the text]
  const rule = (type, points, why, spans, edits = false) => spans.forEach((s) => found.push({ type, points, why, ...s, edits }));
  rule('cut', 0.2, 'makes the request sound optional', all(HEDGE, p), true);
  rule('cut', 0.2, 'doesn’t change the answer', all(FILLER, p), true);
  rule('fix', 0.3, 'doesn’t say what to do', all(VAGUE_GOAL, p));
  rule('fix', 0.5, 'is vague', all(VAGUE, p));
  all(NEGATIVES, p).forEach((s) => rule('fix', 0.4, 'says what to avoid, not what to do', [s], POSITIVE.some((re) => re.test(s.text.trim()))));
  rule('fix', 0.4, 'asks for two things at once', list.filter((s) => MULTI.test(s.text)));
  const m = !DELIMITED.test(p) && words <= 120 && MATERIAL.exec(p);
  if (m && !/:\s*\S/.test(p.slice(m.index + m[0].length)) && !/\b(?:only|just|return|output|give|produce)\s+(?:\w+\s+){0,2}$/i.test(p.slice(0, m.index))) {
    found.push({ type: 'add', points: 1 });
  }
  if (kind === 'creative' && !has[3]) found.push({ type: 'add', points: 0.3 });
  const brief = all(new RegExp(BRIEF, 'gi'), p)[0];
  const detail = all(new RegExp(DETAIL, 'gi'), p)[0];
  if (brief && detail) rule('fix', 1, 'contradicts another word', [brief, detail]);
  const counts = [...p.matchAll(COUNTS)];
  if (new Set(counts.map((c) => c[1])).size > 1) rule('fix', 1, 'gives a second word count', all(COUNTS, p));
  if (kind !== 'code') {
    const brackets = all(/\[[^\]]*\]/g, p);
    const runs = [[]];
    all(SHOUT, p).filter((s) => !ACRONYMS.has(s.text) && !brackets.some((b) => b.start <= s.start && s.start < b.end)).forEach((s) => {
      const last = runs[runs.length - 1];
      if (last.length && p.slice(last[last.length - 1].end, s.start) !== ' ') runs.push([s]); else last.push(s);
    });
    rule('fix', 0.3, 'is shouting', runs.filter((r) => r.length > 1).flat(), true);
  }
  const seen = new Set();
  list.forEach((s) => {
    const key = s.text.toLowerCase().replace(/\W+/g, ' ').trim();
    if (/^(?:```|"""|[\w ]{1,20}:\s)/.test(s.text)) return;
    if (seen.has(key)) rule('cut', 0.3, 'repeats an earlier sentence', [s], true);
    seen.add(key);
  });
  if (words < 5) rule('fix', 1, 'is too short to be specific', [{ text: p, start: 0, end: p.length }]);
  if (!has[5] && PATTERN_TASK.test(p)) found.push({ type: 'add', points: 0.3 });

  const data = quoted(p);
  const taken = [];
  const kept = found.filter((f) => {
    if (f.start === undefined) return true;
    if (data.some(([a, b]) => a <= f.start && f.end <= b)) return false;
    if (f.edits) {
      if (taken.some(([a, b]) => f.start < b && a < f.end)) return false;
      taken.push([f.start, f.end]);
    }
    return true;
  });
  const attack = INJECTION.test(p);
  const w = WEIGHTS[kind];
  const round = (n) => Math.round(n * 10) / 10;
  const base = round((10 * w.reduce((n, x, i) => n + (has[i] ? x : 0), 0)) / w.reduce((a, b) => a + b));
  const lost = Math.min(5, kept.reduce((n, f) => n + f.points, attack ? 2 : 0));
  return {
    score: round(Math.max(0, base - lost)),
    marks: kept.filter((f) => f.start !== undefined),
    missing: PARTS.filter((_, i) => w[i] && !has[i]),
    attack,
  };
}
