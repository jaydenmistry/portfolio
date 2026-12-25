import type { CSSProperties } from 'react';

const ring = [0, 1, 2, 3, 4].map((i) => {
  const angle = (i * 72 - 90) * (Math.PI / 180);
  return { id: i + 1, x: Math.round(150 + 104 * Math.cos(angle)), y: Math.round(140 + 98 * Math.sin(angle)) };
});
const [leader, ...followers] = ring;
const pairs = ring.flatMap((a) => ring.filter((b) => b.id > a.id).map((b) => [a, b] as const));

/** Five nodes, with the leader checking in on the rest. A still of the demo, for the home page tile. */
export default function ClusterFigure() {
  return (
    <svg aria-hidden viewBox="0 0 300 276" className="mx-auto w-full max-w-[19rem]">
      {pairs.map(([a, b]) => (
        <line key={`${a.id}${b.id}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} strokeWidth="1.5" className={a === leader ? 'stroke-accent/40' : 'stroke-separator'} />
      ))}
      {followers.map((f, i) => (
        <circle
          key={f.id}
          cx={leader.x}
          cy={leader.y}
          r="4"
          className="cluster-packet fill-accent"
          style={{ '--dx': `${f.x - leader.x}px`, '--dy': `${f.y - leader.y}px`, '--i': i } as CSSProperties}
        />
      ))}
      {ring.map((n) => (
        <g key={n.id}>
          <circle cx={n.x} cy={n.y} r="24" strokeWidth="1.5" className={n === leader ? 'fill-accent-fill stroke-accent-fill' : 'fill-elevated stroke-separator'} />
          <text x={n.x} y={n.y + 5.5} textAnchor="middle" className={`text-[16px] font-semibold ${n === leader ? 'fill-white' : 'fill-label'}`}>
            n{n.id}
          </text>
        </g>
      ))}
    </svg>
  );
}
