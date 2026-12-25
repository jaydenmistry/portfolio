import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import localFont from 'next/font/local';
import './globals.css';
import { site, experience } from '@/lib/data';
import { themePalette, themeScript } from '@/lib/theme';
import MotionProvider from '@/components/MotionProvider';

export const metadata: Metadata = {
  metadataBase: new URL('https://jmistry.com'),
  title: 'Jayden Mistry | Software Engineer',
  description:
    'Jayden Mistry is an incoming backend intern at IBM and a Computer Science student at the University of Georgia, graduating December 2027. Co-founder of Spotr and Director of Infrastructure for Kappa Theta Pi.',
  openGraph: {
    title: 'Jayden Mistry | Software Engineer',
    description: 'Incoming backend intern at IBM, and Computer Science at UGA. Full-stack products, and the infrastructure they ship on.',
    url: 'https://jmistry.com',
    siteName: 'Jayden Mistry',
    type: 'website',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Jayden Mistry | Software Engineer',
    description: 'Incoming backend intern at IBM, and Computer Science at UGA. Full-stack products, and the infrastructure they ship on.',
  },
};

const education = experience.find(
  (item) => item.role.startsWith('B.S.') || /university|college/i.test(item.org),
);

const personJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: site.name,
  jobTitle: site.role,
  url: process.env.NEXT_PUBLIC_SITE_URL ?? 'https://jmistry.com',
  email: site.email,
  homeLocation: site.location,
  sameAs: [site.github, site.linkedin],
  ...(education ? { affiliation: { '@type': 'CollegeOrUniversity', name: education.org } } : {}),
};

// SF Pro can't be served from a website (Apple's license), so Inter, the
// closest open font, stands in where the system has no SF: Windows, Android,
// Linux. Apple devices match -apple-system first and never download it, so
// it isn't preloaded. Latin subset with weight and optical-size axes.
const inter = localFont({
  src: './fonts/inter-latin-opsz.woff2',
  variable: '--font-inter',
  weight: '100 900',
  display: 'swap',
  preload: false,
});

const umamiSrc = process.env.NEXT_PUBLIC_UMAMI_SRC;
const umamiWebsiteId = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;

export const viewport: Viewport = {
  // Follows the OS; the head script overrides both when a theme is pinned.
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: themePalette.light.background },
    { media: '(prefers-color-scheme: dark)', color: themePalette.dark.background },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // The theme script sets data-theme on <html> before hydration.
    // data-scroll-behavior keeps smooth scrolling for links within a page only.
    <html lang="en" className={inter.variable} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="font-sans">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd).replace(/</g, '\\u003c') }}
        />
        <a
          href="#main"
          className="fixed left-4 top-4 z-[100] -translate-y-24 rounded-full bg-accent-fill px-5 py-3 text-callout font-medium text-white transition-transform focus:translate-y-0"
        >
          Skip to content
        </a>
        <MotionProvider>{children}</MotionProvider>
        {umamiSrc && umamiWebsiteId ? (
          <Script
            src={umamiSrc}
            data-website-id={umamiWebsiteId}
            data-domains="jmistry.com"
            strategy="afterInteractive"
          />
        ) : null}
      </body>
    </html>
  );
}
