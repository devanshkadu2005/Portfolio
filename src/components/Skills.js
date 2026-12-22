import React from 'react';

// The second value is the project on this page that uses the skill.
const GROUPS = [
  ['Languages & Fundamentals', [
    ['C / C++'], ['Python', 'agniya'], ['JavaScript / TypeScript', 'agniya'], ['Rust', 'cedar'], ['SQL', 'widviz'],
    ['Data Structures & Algorithms'], ['Complexity Analysis'],
  ]],
  ['Systems & Security', [
    ['Homomorphic Encryption', 'agniya'], ['Paillier Cryptosystem', 'agniya'], ['Operating Systems'], ['Linux & Docker'],
  ]],
  ['Engineering & Frameworks', [
    ['React / Next.js', 'agniya'], ['Node.js / Express'], ['Flask / FastAPI', 'agniya'], ['PostgreSQL / Supabase'], ['Google Cloud APIs'],
  ]],
];

const Skills = ({ onOpen }) => (
  <section id="skills" className="section wrap">
    <h2>Technical arsenal</h2>
    <p className="section-note">Underlined skills open the project where I used them.</p>
    {GROUPS.map(([title, items]) => (
      <div className="skill-row" key={title}>
        <h3>{title}</h3>
        <ul>
          {items.map(([name, project]) => (
            <li key={name}>
              {project ? <button onClick={() => onOpen(project)}>{name}</button> : name}
            </li>
          ))}
        </ul>
      </div>
    ))}
  </section>
);

export default Skills;
