import React, { useEffect, useState } from 'react';

export const CountUpNumber = ({ value = 0, duration = 700, decimals = 0, suffix = '' }) => {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const target = Number(value) || 0;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setShown(target); return undefined; }
    let raf;
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / duration);
      setShown(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);

  return <span>{shown.toFixed(decimals)}{suffix}</span>;
};
