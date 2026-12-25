import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Footer from '@/components/Footer';
import Navbar from '@/components/Navbar';
import WriteUp from '@/components/work/WriteUp';
import { studies } from '@/components/work/studies';
import { findProject, projects, site } from '@/lib/data';

type Props = { params: Promise<{ slug: string }> };

// Every write-up is built ahead of time, and any other address is a 404.
export const dynamicParams = false;
export const generateStaticParams = () => projects.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = findProject((await params).slug);
  if (!project) return {};
  const url = `/work/${project.slug}`;
  const card = { title: `${project.title} | ${site.name}`, description: project.blurb };
  return {
    ...card,
    alternates: { canonical: url },
    openGraph: { ...card, url, siteName: site.name, type: 'article', locale: 'en_US' },
    twitter: { ...card, card: 'summary_large_image' },
  };
}

export default async function WorkPage({ params }: Props) {
  const { slug } = await params;
  const project = findProject(slug);
  const Study = studies[slug];
  if (!project || !Study) notFound();
  return (
    <>
      <Navbar section="work" />
      <WriteUp project={project}>
        <Study />
      </WriteUp>
      <Footer />
    </>
  );
}
