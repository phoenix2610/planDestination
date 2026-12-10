import { useMemo } from 'react';

export default function Qr({ seed, size }) {
  const cells = useMemo(() => {
    let h = 0;
    for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const out = [];
    for (let i = 0; i < 441; i++) {
      h = (h * 1103515245 + 12345) >>> 0;
      const x = i % 21;
      const y = Math.floor(i / 21);
      const f = [[0, 0], [14, 0], [0, 14]].find(([a, b]) => x >= a - 1 && x < a + 8 && y >= b - 1 && y < b + 8);
      if (f) {
        const fx = x - f[0];
        const fy = y - f[1];
        const inside = fx >= 0 && fx < 7 && fy >= 0 && fy < 7;
        out.push(inside && (fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx >= 2 && fx <= 4 && fy >= 2 && fy <= 4)));
      } else out.push((h >> 16) % 2 === 0);
    }
    return out;
  }, [seed]);
  return <div className="qr" style={size ? { width: size, height: size } : undefined}>{cells.map((on, i) => <i key={i} className={on ? 'on' : ''} />)}</div>;
}

