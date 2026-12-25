import type { ReactNode } from 'react';
import Link from 'next/link';
import Chips from '@/components/work/Chips';
import { KeepTogether } from '@/components/work/parts';
import SpotlightTile, { TileLink } from '@/components/SpotlightTile';
import { ArrowUpRightIcon, ChevronLeftIcon, ChevronRightIcon } from '@/components/icons';
import { repoEvent } from '@/lib/analytics';
import { projects, type Project } from '@/lib/data';

/** Links to the running project and its source. */
export function ProjectLinks({ project }: { project: Project }) {
  if (!project.live && !project.repo) return null;
  return (
    <p className="m-0 flex flex-wrap items-center gap-x-7 gap-y-3 text-[1.0625rem]">
      {project.live ? (
        // Crawlers shouldn't open guest sessions.
        <a className="button-filled min-h-12 px-6 text-[1.0625rem]" href={project.live.href} rel={project.live.href.includes('?') ? 'nofollow' : undefined}>
          {project.live.label}
          <ArrowUpRightIcon width={15} height={15} />
        </a>
      ) : null}
      {project.repo ? (
        <a className="link-chevron" href={project.repo} {...repoEvent(project.slug)}>
          Source on GitHub
          <ArrowUpRightIcon width={15} height={15} />
        </a>
      ) : null}
    </p>
  );
}

/** The frame around every write-up: title, facts, the story, and where to go next. */
export default function WriteUp({ project, children }: { project: Project; children: ReactNode }) {
  const next = projects[(projects.indexOf(project) + 1) % projects.length];
  return (
    <main id="main" className="pb-24 md:pb-32">
      <article aria-labelledby="title" className="flex flex-col gap-16 md:gap-24">
        <header className="container-content flex flex-col gap-8 pt-10 md:gap-10 md:pt-16">
          <Link href="/#work" className="link-chevron self-start text-callout">
            <ChevronLeftIcon width={14} height={14} />
            All work
          </Link>
          <div className="flex max-w-3xl flex-col gap-4">
            <p className="hero-in m-0 text-headline font-semibold text-accent">{project.kind}</p>
            <h1 id="title" className="hero-in m-0 text-balance text-title-1 text-label">
              <KeepTogether>{project.title}</KeepTogether>
            </h1>
            <p className="hero-in m-0 text-pretty text-headline text-label-2">{project.summary}</p>
            <div className="pt-2">
              <ProjectLinks project={project} />
            </div>
          </div>
          <div className="grid gap-x-10 gap-y-5 border-t border-separator pt-6 md:grid-cols-3">
            <dl className="contents">
              {project.facts.map((fact) => (
                <div key={fact.label} className="flex flex-col gap-0.5">
                  <dt className="text-callout text-label-2">{fact.label}</dt>
                  <dd className="m-0 text-pretty text-[1.0625rem] font-medium text-label">{fact.value}</dd>
                </div>
              ))}
            </dl>
            <div className="md:col-span-3">
              <Chips items={project.stack} on="background" />
            </div>
          </div>
        </header>

        {children}
      </article>

      <nav aria-label="Next project" className="container-content pt-24 md:pt-32">
        <SpotlightTile className="reveal flex flex-col gap-2 p-7 md:p-10">
          <p className="m-0 text-callout font-medium text-label-2">Next</p>
          <h2 className="m-0 text-title-2 text-label">
            <TileLink href={`/work/${next.slug}`}>
              <KeepTogether>{next.title}</KeepTogether>
            </TileLink>
          </h2>
          <p className="m-0 max-w-[40rem] text-pretty text-body text-label-2">{next.blurb}</p>
          <span aria-hidden className="link-chevron mt-2 text-[1.0625rem]">
            {next.cta}
            <ChevronRightIcon width={15} height={15} />
          </span>
        </SpotlightTile>
      </nav>
    </main>
  );
}
