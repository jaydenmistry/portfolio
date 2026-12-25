import type { ReactNode } from 'react';
import SectionHeading from '@/components/SectionHeading';
import SpotlightTile, { TileLink } from '@/components/SpotlightTile';
import ClusterFigure from '@/components/figures/ClusterFigure';
import TrafficSpine from '@/components/figures/TrafficSpine';
import { ArrowUpRightIcon, ChevronRightIcon } from '@/components/icons';
import { shots, shotSrc, shotSrcSet, type Shot } from '@/components/work/shots';
import { KeepTogether } from '@/components/work/parts';
import { projects, type Project } from '@/lib/data';

/**
 * How each project looks on the home page. Wide tiles have room for a
 * screenshot beside or below the text; narrow ones get a tall figure.
 */
const looks: Record<string, { span: string; figure: ReactNode }> = {
  spotr: {
    span: 'md:col-span-2 lg:col-span-4 md:min-h-[37rem]',
    figure: <Capture shot={shots.spotrCards} sizes="(min-width: 768px) 640px, 92vw" className="product-shot -mb-32 ml-auto w-full rounded-2xl shadow-float md:-mb-40 md:w-[94%]" />,
  },
  'kv-store': {
    span: 'lg:col-span-2',
    figure: (
      <div className="mt-auto pt-8">
        <ClusterFigure />
      </div>
    ),
  },
  chat: {
    span: 'lg:col-span-3',
    figure: <Capture shot={shots.chatRoom} sizes="(min-width: 768px) 560px, 92vw" className="-mb-24 -mr-16 w-[calc(100%+4rem)] max-w-none rounded-xl shadow-float" />,
  },
  'homelab-panel': {
    span: 'lg:col-span-3',
    figure: <Capture shot={shots.panel} sizes="(min-width: 768px) 500px, 92vw" className="-mx-3 -mb-3 w-[calc(100%+1.5rem)] max-w-none md:-mx-4 md:w-[calc(100%+2rem)]" />,
  },
  infrastructure: {
    span: 'lg:col-span-2',
    figure: (
      <div className="mt-auto pt-8">
        <TrafficSpine />
      </div>
    ),
  },
  optimus: {
    span: 'md:col-span-2 lg:col-span-4',
    figure: <Capture shot={shots.optimusOverview} sizes="(min-width: 768px) 700px, 92vw" className="-mb-24 ml-auto w-full rounded-xl shadow-float md:w-[88%]" />,
  },
};

/** Tile art, usually running off the bottom edge. The case study shows it in full, so it's decorative here. */
function Capture({ shot, sizes, className }: { shot: Shot; sizes: string; className: string }) {
  return (
    <div aria-hidden className="mt-auto pt-9">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={shotSrc(shot)}
        srcSet={shotSrcSet(shot)}
        sizes={sizes}
        alt=""
        width={shot.widths[1]}
        height={shot.height}
        loading="lazy"
        decoding="async"
        className={`block h-auto ${className}`}
      />
    </div>
  );
}

function Tile({ project }: { project: Project }) {
  const look = looks[project.slug];
  return (
    // The id keeps old links such as /#spotr landing on the right project.
    <SpotlightTile id={project.slug} className={`reveal flex scroll-mt-20 flex-col p-7 md:p-10 ${look.span}`}>
      <div className="relative flex flex-col gap-3">
        <p className="m-0 text-callout font-medium text-label-2">
          {project.kind}
          <span className="font-normal"> · {project.when}</span>
        </p>
        <h3 className={`m-0 text-balance text-label ${project.slug === 'spotr' ? 'text-title-1' : 'text-title-3'}`}>
          <TileLink href={`/work/${project.slug}`}>
            <KeepTogether>{project.title}</KeepTogether>
          </TileLink>
        </h3>
        <p className="m-0 max-w-[34rem] text-pretty text-body text-label-2">{project.blurb}</p>
        <p className="m-0 mt-1 flex flex-wrap items-center gap-x-6 gap-y-2 text-[1.0625rem]">
          <span aria-hidden className="link-chevron">
            {project.cta}
            <ChevronRightIcon width={15} height={15} />
          </span>
          {project.live ? (
            <a className="link-chevron relative z-10" href={project.live.href} rel={project.live.href.includes('?') ? 'nofollow' : undefined}>
              {project.live.label}
              <ArrowUpRightIcon width={15} height={15} />
            </a>
          ) : null}
        </p>
      </div>
      {look.figure}
    </SpotlightTile>
  );
}

export default function Work() {
  return (
    <section id="work" aria-labelledby="work-title" className="container-content flex scroll-mt-12 flex-col gap-8 md:gap-10">
      <SectionHeading id="work-title" title="Selected work" />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-6">
        {projects.map((project) => (
          <Tile key={project.slug} project={project} />
        ))}
      </div>
    </section>
  );
}
