import React from 'react';

const Experience = () => {
  return (
    <section id="experience" className="section wrap">
      <h2>Experience</h2>
      <article className="job">
        <div className="job-head">
          <h3>KraftX Works</h3>
          <p>Software Developer Intern</p>
          <p className="soft">Nov 2025 – Mar 2026</p>
        </div>
        <div className="job-body">
          <p>
            Architected and delivered production-ready full-stack web applications using <strong>React, TypeScript, Node.js, and Python</strong>. Central to this architecture was the integration of <strong>Supabase</strong> and <strong>Firebase</strong> to enable robust, real-time data management for enterprise clients.
          </p>
          <p>
            Engineered automated backend workflows utilizing <strong>Google Cloud APIs</strong>, significantly reducing manual operational overhead and improving overall system response times. Additionally, I integrated <strong>Razorpay</strong> payment gateways and custom webhooks, streamlining payment link generation and ensuring instant transaction status synchronization across the platform.
          </p>
          <p>
            Collaborated directly with multiple clients to gather core functional requirements, rigorously manage project scope, and ensure that complex, highly-performant web platforms were delivered strictly on schedule.
          </p>
        </div>
      </article>
      <article className="job">
        <div className="job-head">
          <h3>Vishwakarma Institute of Technology</h3>
          <p>B.Tech, Computer Science (Data Science)</p>
          <p className="soft">2024 – 2028, Pune</p>
        </div>
        <div className="job-body">
          <p>CGPA <strong>8.59</strong></p>
        </div>
      </article>
    </section>
  );
};

export default Experience;
