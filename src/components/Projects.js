import React, { useEffect, useRef, useState } from 'react';
import { external, prefersReduced } from '../lib/env';
import useMedia from '../lib/useMedia';
import Stage from './Stage';
import useAgniya from './demos/agniya';
import useCedar from './demos/cedar';
import useWidviz from './demos/widviz';

const PROJECTS = [
  {
    id: 'agniya',
    question: 'Can a server add up numbers it can’t read?',
    title: 'AGNIYA',
    role: 'Analytics on Encrypted Data',
    date: 'Aug 2025 – Nov 2026',
    github: 'https://github.com/devanshkadu2005/agniya.git',
    description: (
      <>
        <p>Co-developed a Python library, Flask API and Next.js dashboard that run <strong>SUM, AVG, COUNT, MEDIAN and GROUP BY queries on Paillier-2048 encrypted data</strong>. By default the keys stay in the browser, which checks every answer the server returns.</p>
        <p>On a 4-core laptop, the library encrypts 1,000,000 values in about 6 seconds and sums them in about 123 ms, with exact results. Range filters use order-preserving tags, which reveal the order of the values.</p>
      </>
    ),
    tech: ['Python', 'Paillier', 'Flask', 'Next.js', 'TypeScript'],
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
        <p>It gets through <strong>1,024 combinations in under half a second</strong>, using about 14 MB of memory. I worked on design, testing and documentation.</p>
      </>
    ),
    tech: ['Rust', 'AWS Cedar', 'serde_json', 'clap'],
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
  const demos = { agniya: useAgniya(), cedar: useCedar(), widviz: useWidviz() };
  const wide = useMedia('(min-width: 940px) and (min-height: 520px)');
  const [active, setActive] = useState('agniya');
  const articles = useRef({});
  const intros = useRef({});
  intros.current = { agniya: demos.agniya.intro, cedar: demos.cedar.intro, widviz: demos.widviz.intro };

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
            {PROJECTS.map(({ id, question, title, role, date, github, description, tech }) => (
              <article key={id} id={`project-${id}`} data-id={id} className="project" ref={(el) => { articles.current[id] = el; }}>
                <h3>{question}</h3>
                <p className="project-name"><strong>{title}</strong> {role}</p>
                <p className="soft">{date}</p>
                {!wide && <Stage demos={{ [id]: demos[id] }} id={id} />}
                <div className="project-desc">{description}</div>
                <p className="soft project-tech">{tech.join(', ')}</p>
                <a href={github} {...external} className="btn" aria-label={`View the ${title} repository`}>View repository</a>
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
