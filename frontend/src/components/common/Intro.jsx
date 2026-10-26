import React, { useEffect, useState } from 'react';
import { Logo } from './Logo';
import { NeuralNet } from './NeuralNet';

// Opening sequence: the logo draws itself, a model "trains" as the loader, then the page slides away.
export const Intro = ({ onDone, duration = 4200 }) => {
  const [p, setP] = useState(0);
  const [out, setOut] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const total = reduce ? 500 : duration;
    const t0 = performance.now();
    let raf;
    let timer;
    const step = (now) => {
      const v = Math.min(1, (now - t0) / total);
      setP(v);
      if (v < 1) raf = requestAnimationFrame(step);
      else timer = setTimeout(() => setOut(true), 350);
    };
    raf = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(raf); clearTimeout(timer); };
  }, [duration]);

  useEffect(() => {
    if (!out) return undefined;
    const id = setTimeout(onDone, 700);
    return () => clearTimeout(id);
  }, [out, onDone]);

  const loss = 2.3 * Math.exp(-4.2 * p) + 0.04;
  const epoch = Math.round(p * 30);

  return (
    <div className={`intro ${out ? 'out' : ''}`} role="dialog" aria-label="Welcome to modellab">
      <div className="intro-head">
        <Logo size={76} animated />
        <h1 className="intro-word">modellab</h1>
        <p className="intro-tag">Every experiment, kept and compared.</p>
        <div className="intro-meter" aria-hidden="true">
          <div className="intro-bar"><span style={{ width: `${p * 100}%` }} /></div>
          <div className="intro-stats">
            <span>epoch {epoch} / 30</span>
            <span>loss {loss.toFixed(3)}</span>
          </div>
        </div>
      </div>
      <div className="intro-net"><NeuralNet height="fill" /></div>
      <button type="button" className="btn btn-ghost btn-sm intro-skip" onClick={() => setOut(true)}>Skip intro</button>
    </div>
  );
};
