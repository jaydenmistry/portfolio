import { ogAuthor, ogImage, ogSize } from '@/lib/og';
import { site } from '@/lib/data';

export const alt = ogAuthor;
export const size = ogSize;
export const contentType = 'image/png';

export default function OpengraphImage() {
  return ogImage({ above: site.now, title: site.name, text: site.headline, below: site.education });
}
