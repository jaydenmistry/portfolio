import { ogAuthor, ogImage, ogSize } from '@/lib/og';
import { findProject, projects, site } from '@/lib/data';

export const alt = `A project by ${ogAuthor}`;
export const size = ogSize;
export const contentType = 'image/png';
export const generateStaticParams = () => projects.map(({ slug }) => ({ slug }));

export default async function OpengraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const project = findProject((await params).slug);
  if (!project) return new Response('Not found', { status: 404 });
  return ogImage({ above: project.kind, title: project.title, text: project.blurb, below: `${site.name} · ${project.when}` });
}
