import SectionHeading from '@/components/SectionHeading';
import { experience, tools } from '@/lib/data';

export default function Experience() {
  return (
    <section id="experience" aria-labelledby="experience-title" className="container-content flex scroll-mt-12 flex-col gap-10 md:gap-14">
      <SectionHeading id="experience-title" title="Experience" />

      {/* A timeline whose line grows as you scroll down it. Each entry draws
          the line from its dot to the next one; the dots stay put while the
          text slides in, so they always sit on the line. */}
      <ol className="m-0 flex list-none flex-col p-0">
        {experience.map((item, index) => (
          <li key={item.org} className="relative grid gap-1.5 pb-10 pl-9 last:pb-0 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-0 lg:pl-0 lg:pb-12">
            {index < experience.length - 1 ? (
              <span aria-hidden className="timeline-line absolute -bottom-3.5 left-[0.3125rem] top-3.5 w-0.5 bg-separator lg:left-[16.3125rem]" />
            ) : null}
            <span aria-hidden className="absolute left-0 top-2 h-3 w-3 rounded-full border-2 border-accent bg-background lg:left-[16rem]" />
            <p className="reveal m-0 text-callout text-label-2 lg:pr-10 lg:pt-1 lg:text-right">
              {item.dates}
              <span className="block">{item.location}</span>
            </p>
            <div className="reveal flex flex-col gap-1 lg:pl-12">
              <h3 className="m-0 text-title-3 text-label">{item.org}</h3>
              <p className="m-0 text-headline font-medium text-label">{item.role}</p>
              {item.body ? <p className="m-0 mt-1.5 max-w-[44rem] text-pretty text-body text-label-2">{item.body}</p> : null}
            </div>
          </li>
        ))}
      </ol>

      <div className="reveal tile p-7 md:p-10">
        <h3 className="m-0 text-title-3 text-label">Tools I use</h3>
        <dl className="m-0 mt-5 flex flex-col">
          {tools.map((group) => (
            <div key={group.label} className="grid gap-0.5 border-t border-separator py-3.5 last:pb-0 md:grid-cols-[12rem_minmax(0,1fr)] md:gap-6">
              <dt className="text-callout text-label-2 md:pt-0.5">{group.label}</dt>
              <dd className="m-0 text-pretty text-[1.0625rem] text-label">{group.items.join(', ')}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
