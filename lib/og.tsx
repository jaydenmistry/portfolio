import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { site } from '@/lib/data';

export const ogSize = { width: 1200, height: 630 };

// Vendored Inter (OFL, see assets/fonts/Inter-OFL.txt), the site's fallback
// for SF Pro, whose licence does not allow bundling it. Static .woff files,
// because the image renderer reads neither woff2 nor variable fonts, and the
// images must build without network access. They're all rendered at build.
const font = (file: string) => readFile(join(process.cwd(), 'assets/fonts', file));

/** The link preview: a line above, a big title, a sentence, and a line below. */
export async function ogImage({ above, title, text, below }: { above: string; title: string; text: string; below: string }) {
  const [sans400, sans600, sans700] = await Promise.all([
    font('inter-latin-400-normal.woff'),
    font('inter-latin-600-normal.woff'),
    font('inter-latin-700-normal.woff'),
  ]);
  // Long titles and sentences step down, so there's always air around them.
  const long = title.length > 14;
  const wordy = long || text.length > 90;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 72,
          background: '#FFFFFF',
          color: '#1D1D1F',
          fontFamily: 'Inter',
        }}
      >
        <div style={{ display: 'flex', fontSize: 30, fontWeight: 600, color: '#6E44B0' }}>{above}</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{ fontSize: long ? 88 : 132, fontWeight: 700, letterSpacing: long ? -3 : -5, lineHeight: 1.02 }}>{title}</div>
          <div style={{ fontSize: wordy ? 36 : 46, fontWeight: 600, lineHeight: 1.25, maxWidth: 1020, letterSpacing: -0.5 }}>{text}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', fontSize: 28, color: '#6E6E73' }}>{below}</div>
          <div
            style={{
              display: 'flex',
              padding: '14px 30px',
              borderRadius: 999,
              background: '#7D4FC0',
              color: '#FFFFFF',
              fontSize: 28,
              fontWeight: 600,
            }}
          >
            {new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://jmistry.com').host}
          </div>
        </div>
      </div>
    ),
    {
      ...ogSize,
      fonts: [
        { name: 'Inter', data: sans400, weight: 400, style: 'normal' },
        { name: 'Inter', data: sans600, weight: 600, style: 'normal' },
        { name: 'Inter', data: sans700, weight: 700, style: 'normal' },
      ],
    },
  );
}

export const ogAuthor = `${site.name}, ${site.role.toLowerCase()}`;
