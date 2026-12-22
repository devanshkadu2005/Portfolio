import React, { useEffect, useRef, useState } from 'react';
import { external, prefersReduced } from '../lib/env';
import useMedia from '../lib/useMedia';
import Stage from './Stage';
import useDrive from './demos/drive';
import useAgniya from './demos/agniya';
import useAvanguard from './demos/avanguard';
import useLostFound from './demos/lostfound';
import useCadence from './demos/cadence';
import useEmotion from './demos/emotion';
import useCedar from './demos/cedar';
import useWidviz from './demos/widviz';
import useMediKiosk from './demos/medikiosk';
import usePunePocket from './demos/punepocket';
import usePromptLens from './demos/promptlens';

// strongest first
const PROJECTS = [
  {
    id: 'drive',
    question: 'What does your cloud drive know about you?',
    title: 'Encrypted Drive',
    role: 'File Storage the Server Can’t Read',
    date: 'Dec 2026',
    github: 'https://github.com/devanshkadu2005/encrypted-drive',
    description: (
      <>
        <p>Store, search and share files on a server that never gets their contents, your searches or your password. There is a Windows app, an Android app and a command line. It is student work and hasn’t been audited.</p>
        <p>I also attacked it. With simple search on the server, 12 planted emails gave away all 500 test searches. A stronger method from a 2018 paper protected past searches but not new ones, so <strong>search runs on your device by default</strong>.</p>
      </>
    ),
    tech: ['Rust', 'Tauri', 'SQLite', 'OPAQUE', 'XChaCha20'],
  },
  {
    id: 'agniya',
    question: 'Can a server add up numbers it can’t read?',
    title: 'AGNIYA',
    role: 'Analytics on Encrypted Data',
    date: 'Aug 2025 – Nov 2026',
    github: 'https://github.com/devanshkadu2005/agniya.git',
    description: (
      <>
        <p>Our team of four built a Python library, Flask API and Next.js dashboard that run <strong>SUM, AVG, COUNT, MEDIAN and GROUP BY queries on Paillier-2048 encrypted data</strong>. By default the keys stay in the browser, which checks every answer the server returns.</p>
        <p>On a 4-core laptop, the library encrypts 1,000,000 values in about 6 seconds and sums them in about 123 ms, with exact results. Range filters use order-preserving tags, which reveal the order of the values.</p>
      </>
    ),
    tech: ['Python', 'Paillier', 'Flask', 'Next.js', 'TypeScript'],
  },
  {
    id: 'avanguard',
    question: 'What should a chatbot never get to read?',
    title: 'Avanguard',
    role: 'Chatbot That Checks Both Sides',
    date: 'May 2026 – Dec 2026',
    github: 'https://github.com/devanshkadu2005/Avanguard',
    description: (
      <>
        <p>Checks every message before the AI sees it, and every reply before the user does. It removes emails, phone numbers and card numbers, and blocks attempts to override the AI. <strong>If a check can’t run, the message is blocked.</strong></p>
        <p>A second AI judges what the fixed patterns miss. When it catches a new attack, the pattern waits for an admin to approve it. A dashboard shows admins each check on each message. We were a team of four, and I wrote the code.</p>
      </>
    ),
    tech: ['Python', 'FastAPI', 'React', 'PostgreSQL', 'Llama 3.1'],
  },
  {
    id: 'medikiosk',
    question: 'Can a machine read a prescription safely?',
    title: 'MediKiosk',
    role: 'Clinic Check-in by Voice or Touch',
    date: 'Sep 2026 – Dec 2026',
    github: 'https://github.com/devanshkadu2005/medikiosk',
    live: 'https://medikiosk-bice.vercel.app',
    description: (
      <>
        <p>A clinic kiosk our team built for Smart India Hackathon 2026. A patient describes the problem by voice or touch in one of six languages, and the doctor gets it in a queue.</p>
        <p>My part was reading prescriptions and lab reports, voice and translation for Indian languages, and the summary the doctor sees. <strong>When the paper doesn’t say something, the record says so instead of guessing.</strong> It is a prototype, for made-up patients only.</p>
      </>
    ),
    tech: ['React', 'Flask', 'MongoDB', 'Gemini', 'Bhashini'],
  },
  {
    id: 'punepocket',
    question: 'When do you have to leave to make curfew?',
    title: 'Pune Pocket',
    role: 'Group Outings for Hostel Students',
    date: 'Dec 2026',
    github: 'https://github.com/devanshkadu2005/Pune-Pocket',
    live: 'https://pune-pocket-web.onrender.com',
    description: (
      <>
        <p>A group picks a place together, gets a plan that ends before curfew, and splits the bill afterwards. <strong>Budgets stay private</strong>: the group only sees a range, and only once three people have answered.</p>
        <p>The planner checks every order of up to four stops against the budget, opening hours and curfew. It is live but still being tested: fares and travel times are estimates, and the app labels them that way.</p>
      </>
    ),
    tech: ['React', 'TypeScript', 'FastAPI', 'Supabase', 'Leaflet'],
  },
  {
    id: 'lostfound',
    question: 'Is this the bottle you lost?',
    title: 'Campus Lost & Found',
    role: 'Matching Lost Items With Found Ones',
    date: 'May 2026 – Dec 2026',
    github: 'https://github.com/devanshkadu2005/Lost_And_Found',
    live: 'https://lost-and-found-two-inky.vercel.app',
    description: (
      <>
        <p>Students report what they lost or found, and the site tells both people about likely matches. The owner claims an item with proof in a private chat, and the finder or an admin approves it.</p>
        <p>All <strong>12 database tables are locked with Row Level Security</strong>, so the public key in the browser can’t change them. Forms are checked again on the server.</p>
      </>
    ),
    tech: ['Next.js', 'TypeScript', 'PostgreSQL', 'Prisma', 'Supabase'],
  },
  {
    id: 'cadence',
    question: 'Which muscles did you skip?',
    title: 'Cadence',
    role: 'Offline Tracker for Android',
    date: 'Aug 2026 – Dec 2026',
    github: 'https://github.com/devanshkadu2005/Cadence',
    description: (
      <>
        <p>Tracks meals, supplements, gym sets and spending in one app. It works <strong>offline with no account</strong>, and the screens update by themselves as you log.</p>
        <p>Signing in with Google adds a nightly backup to the user’s own Drive, so there is no server to run. A restore happens all at once or not at all.</p>
      </>
    ),
    tech: ['Kotlin', 'Jetpack Compose', 'Room', 'WorkManager'],
  },
  {
    id: 'emotion',
    question: 'Which word gave the feeling away?',
    title: 'Emotion Analyzer',
    role: 'Explains Its Own Answers',
    date: 'Apr 2026 – Dec 2026',
    github: 'https://github.com/devanshkadu2005/Sentiment',
    description: (
      <>
        <p>Labels text with one of six emotions and shows which words led to the answer. I trained five models on 54,263 Reddit comments, and the app mixes the best three.</p>
        <p>The mix gets <strong>65.1% right on 5,427 comments it had never seen</strong>. Always guessing the most common emotion gets 37.9%. It counts words, so “I am not angry” still fools it.</p>
      </>
    ),
    tech: ['Python', 'scikit-learn', 'XGBoost', 'FastAPI', 'LIME'],
  },
  {
    id: 'cedar',
    question: 'Ten access rules. Which ones decide?',
    title: 'AWS Cedar',
    role: 'Access Policy Analyzer: Design, Testing and Documentation',
    date: 'Dec 2025 – Mar 2026',
    github: 'https://github.com/devanshkadu2005/cedar.git',
    description: (
      <>
        <p>A Rust command-line tool made by a team of three. It tests every combination of a set of access rules and scores how often each rule changes the decision (the Banzhaf index).</p>
        <p>It gets through <strong>1,024 combinations in under half a second</strong>, using about 14&nbsp;MB of memory. I worked on design, testing and documentation.</p>
      </>
    ),
    tech: ['Rust', 'AWS Cedar', 'serde_json', 'clap'],
  },
  {
    id: 'promptlens',
    question: 'Which words are wasting your prompt?',
    title: 'PromptLens',
    role: 'Spell-Check for AI Prompts',
    date: 'Nov 2026 – Dec 2026',
    github: 'https://github.com/devanshkadu2005/PE-CP-Sem-5-2026',
    description: (
      <>
        <p>Marks weak spots in a prompt as you type and explains every point of its score. It runs on <strong>18 plain rules with no AI</strong>, so the same prompt always gets the same answer.</p>
        <p>A small AI model on your own computer can then answer the old and new versions, and the app counts which one kept to your limits. I built it for a university course.</p>
      </>
    ),
    tech: ['Python', 'JavaScript', 'Ollama', 'pytest'],
  },
  {
    id: 'widviz',
    question: 'What if a long lecture came down to its key moments?',
    title: 'WidViz',
    role: 'YouTube Video Summarizer: Frontend and UI',
    date: 'Dec 2024 – Mar 2025',
    github: 'https://github.com/Sub-Group-11/widviz.git',
    description: (
      <>
        <p>A desktop app made by a team of three. It summarizes YouTube videos and writes quizzes, with AI models running on the user’s own computer.</p>
        <p>I built the frontend, where students also keep notes and track daily goals.</p>
      </>
    ),
    tech: ['Electron', 'JavaScript', 'HTML', 'CSS'],
  },
];

const Projects = () => {
  const demos = { drive: useDrive(), agniya: useAgniya(), avanguard: useAvanguard(), lostfound: useLostFound(), cadence: useCadence(), emotion: useEmotion(), cedar: useCedar(), widviz: useWidviz(), medikiosk: useMediKiosk(), punepocket: usePunePocket(), promptlens: usePromptLens() };
  const wide = useMedia('(min-width: 940px) and (min-height: 520px)');
  const [active, setActive] = useState(PROJECTS[0].id);
  const articles = useRef({});
  const intros = useRef({});
  intros.current = Object.fromEntries(Object.entries(demos).map(([id, d]) => [id, d.intro]));

  // Whichever project crosses the middle of the window takes the stage.
  useEffect(() => {
    const seen = new Set();
    const stops = [];
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const { id } = e.target.dataset;
      setActive(id);
      if (seen.has(id)) return;
      seen.add(id);
      if (!prefersReduced() && intros.current[id]) stops.push(intros.current[id]());
    }), { rootMargin: '-50% 0px -50% 0px' });
    Object.values(articles.current).forEach((el) => io.observe(el));
    return () => { io.disconnect(); stops.forEach((stop) => stop()); };
  }, []);

  return (
    <section id="projects" className="section">
      <div className="wrap projects-head">
        <h2>Selected projects</h2>
        <ul>
          {PROJECTS.map((p) => <li key={p.id}><a href={`#project-${p.id}`}>{p.title}</a></li>)}
        </ul>
      </div>
      <div className="bench">
        <div className="wrap bench-grid">
          <div>
            {PROJECTS.map(({ id, question, title, role, date, github, live, description, tech }) => (
              <article key={id} id={`project-${id}`} data-id={id} className="project" ref={(el) => { articles.current[id] = el; }}>
                <h3>{question}</h3>
                <p className="project-name"><strong>{title}</strong> {role}</p>
                <p className="soft">{date}</p>
                {!wide && <Stage demos={{ [id]: demos[id] }} id={id} />}
                <div className="project-desc">{description}</div>
                <p className="soft project-tech">{tech.join(', ')}</p>
                <div className="project-links">
                  {live && <a href={live} {...external} className="btn" aria-label={`Visit the live ${title} site`}>Visit live site</a>}
                  <a href={github} {...external} className="btn" aria-label={`View the ${title} repository`}>View repository</a>
                </div>
              </article>
            ))}
          </div>
          {wide && <div><Stage demos={demos} id={active} /></div>}
        </div>
      </div>
    </section>
  );
};

export default Projects;
