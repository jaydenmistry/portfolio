import type { CSSProperties } from 'react';
import TopologyCanvas, { type CanvasEdge, type CanvasNode } from '@/components/figures/TopologyCanvas';
import DrawOnView from '@/components/figures/DrawOnView';
import type { Diagram } from '@/components/figures/diagrams';

/** Delay grows left to right so the drawing follows the request path. */
const delayFor = (x: number) => Math.round((x / 100) * 0.9 * 100) / 100;

function edgePaths(diagram: Diagram): CanvasEdge[] {
  const byId = new Map(diagram.nodes.map((n) => [n.id, n]));
  return diagram.edges.map((e) => {
    const a = byId.get(e.from);
    const b = byId.get(e.to);
    if (!a || !b) throw new Error(`Unknown diagram edge ${e.from} -> ${e.to}`);
    const d =
      e.route ??
      (a.y === b.y
        ? `M${a.x} ${a.y} H${b.x}`
        : a.x === b.x
          ? `M${a.x} ${a.y} V${b.y}`
          : `M${a.x} ${a.y} H${e.via ?? (a.x + b.x) / 2} V${b.y} H${b.x}`);
    return { d, from: e.from, to: e.to, active: e.active, delay: delayFor(Math.min(a.x, b.x)) };
  });
}

/** A service diagram: routed lines on wide screens, stacked layers on narrow ones. */
export default function Topology({ diagram }: { diagram: Diagram }) {
  const nodes: CanvasNode[] = diagram.nodes.map((n) => ({ ...n, delay: delayFor(n.x) }));
  const byId = new Map(diagram.nodes.map((n) => [n.id, n]));
  return (
    <figure className="m-0 flex flex-col gap-4">
      {/* Wide screens: the routed diagram. */}
      <div className="reveal-zoom hidden rounded-tile bg-surface px-10 pb-12 pt-14 xl:block">
        <TopologyCanvas nodes={nodes} edges={edgePaths(diagram)} aspect={diagram.aspect} boundary={diagram.boundary} label={diagram.summary} />
      </div>

      {/* Narrow screens: the same system as stacked layers. */}
      <div className="reveal-zoom rounded-tile bg-surface xl:hidden">
        <DrawOnView as="ol" label="The same system in layers, from top to bottom" className="relative m-0 list-none space-y-6 px-5 py-8 sm:px-8">
          {diagram.layers.map((layer, i) => (
            <li key={layer.name} className="relative grid grid-cols-[1.5rem_minmax(0,1fr)] items-start gap-4">
              {/* Each layer draws the line from its dot to the next one, so the
                  line always ends on a dot however tall a layer wraps. */}
              {i < diagram.layers.length - 1 ? (
                <span
                  aria-hidden
                  className="draw-spine absolute -bottom-9 left-[calc(0.75rem-1px)] top-3 w-0.5 bg-accent/40"
                  style={{ '--draw-delay': `${i * 0.12}s` } as CSSProperties}
                >
                  <span
                    className="traffic-packet traffic-hop absolute -left-1 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-accent"
                    style={{ '--hop': i } as CSSProperties}
                  />
                </span>
              ) : null}
              <span aria-hidden className="relative z-10 mt-1.5 h-3 w-3 justify-self-center rounded-full border-2 border-accent bg-surface" />
              <div>
                <p className="m-0 text-callout font-medium text-label-2">{layer.name}</p>
                <ul className="m-0 mt-2 flex list-none flex-wrap gap-2 p-0">
                  {layer.ids.map((id) => {
                    const n = byId.get(id);
                    if (!n) return null;
                    return (
                      <li key={id} className={`rounded-card px-4 py-2.5 ${n.base ? 'bg-fill' : 'bg-elevated'}`}>
                        <span className="block text-callout font-semibold text-label">{n.label}</span>
                        <span className={`block text-caption ${n.base ? 'text-label/80' : 'text-label-2'}`}>{n.sub}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </li>
          ))}
        </DrawOnView>
      </div>
      <figcaption className="reveal text-balance text-center text-callout text-label-2">
        {diagram.caption}
        <span className="hidden xl:inline"> Point at a box to see what it does.</span>
      </figcaption>
    </figure>
  );
}
