import Link from 'next/link';
import { site } from '@/lib/data';

const links = [
  { label: 'GitHub', href: site.github },
  { label: 'LinkedIn', href: site.linkedin },
  { label: 'Privacy', href: '/privacy' },
];
const linkStyle = 'text-label-2 no-underline transition-colors hover:text-label';

export default function Footer() {
  return (
    <footer className="container-content">
      <div className="flex flex-col gap-4 border-t border-separator py-8 text-caption text-label-2 md:flex-row md:items-center md:justify-between">
        <p className="m-0 text-pretty">
          © 2026 {site.name}. This site runs on a server in my homelab, and{' '}
          <a className="link" href={site.source}>
            the source is on GitHub
          </a>
          .
        </p>
        <ul className="m-0 flex list-none flex-wrap gap-x-6 gap-y-2 p-0">
          {links.map((item) => (
            <li key={item.label}>
              <Link href={item.href} className={linkStyle}>
                {item.label}
              </Link>
            </li>
          ))}
          <li>
            {/* Browsers take #top as the top of the page, even with no such id. */}
            <a href="#top" className={linkStyle}>
              Back to top
            </a>
          </li>
        </ul>
      </div>
    </footer>
  );
}
