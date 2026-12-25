/** Best write throughput measured after each change. From the kvstore README. */
const stages = [
  { change: 'Where it started', detail: 'One disk write per entry', perSecond: 1200, about: true, clients: 'any number of clients' },
  { change: 'Group commit', detail: 'Waiting writes share one disk write', perSecond: 4300, about: true, clients: '32 clients' },
  { change: 'Pipelining', detail: 'Each entry is sent once, not 245 times', perSecond: 22000, about: true, clients: '128 clients' },
  { change: 'Merging and background writes', detail: 'Followers catch up, and the leader doesn’t wait', perSecond: 29159, about: false, clients: '128 clients' },
];
const max = Math.max(...stages.map((s) => s.perSecond));

/** One series, so every bar is the accent and carries its own number. */
export default function ThroughputChart() {
  return (
    <figure className="m-0 flex flex-col gap-4">
      <div className="tile reveal p-6 md:p-10">
        <h3 className="m-0 text-headline font-semibold text-label">Writes per second after each change</h3>
        <ol className="m-0 mt-6 flex list-none flex-col gap-6 p-0 md:gap-5">
          {stages.map((s) => (
            <li key={s.change} className="grid gap-2 md:grid-cols-[17rem_minmax(0,1fr)] md:items-center md:gap-6">
              <div className="flex flex-col">
                <span className="text-callout font-medium text-label">{s.change}</span>
                <span className="text-caption text-label-2">{s.detail}</span>
              </div>
              <div className="flex items-center gap-3 border-l border-separator py-1">
                {/* The number sits outside the bar, so the longest bar leaves room for it. */}
                <span aria-hidden className="chart-bar h-5 shrink-0 rounded-r bg-accent-fill" style={{ width: `calc((100% - 9.5rem) * ${(s.perSecond / max).toFixed(4)})` }} />
                <span className="flex flex-col whitespace-nowrap leading-tight">
                  <span className="text-callout font-semibold text-label">
                    {s.about ? 'about ' : ''}
                    {s.perSecond.toLocaleString('en-US')}
                  </span>
                  <span className="text-caption text-label-2">{s.clients}</span>
                </span>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <figcaption className="text-balance text-center text-callout text-label-2">
        Three nodes on one 4-core machine, sharing one SSD, with 100-byte values.
      </figcaption>
    </figure>
  );
}
