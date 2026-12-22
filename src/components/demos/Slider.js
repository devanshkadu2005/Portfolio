import React from 'react';

const Slider = ({ label, min, max, value, text, onChange }) => (
  <label className="slide" style={{ '--fill': (value - min) / (max - min) }}>
    <span className="sr-only">{label}</span>
    <input type="range" min={min} max={max} value={value} aria-valuetext={text} onChange={(e) => onChange(Number(e.target.value))} />
  </label>
);

export default Slider;
