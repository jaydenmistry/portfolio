'use client';

import Link from 'next/link';
import { useRef, type PointerEvent, type ReactNode } from 'react';
import clsx from 'clsx';

/**
 * A tile that opens a page. The whole surface is one link (see TileLink), and
 * other links can sit on top of it. It presses in on pointer-down, and with a
 * mouse a soft light follows the pointer across its surface, like light
 * catching a material.
 */
export default function SpotlightTile({ id, className, children }: { id?: string; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const frame = useRef(0);

  function onPointerMove(e: PointerEvent<HTMLElement>) {
    if (e.pointerType !== 'mouse') return;
    const { clientX, clientY } = e;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      el.style.setProperty('--spot-x', `${clientX - rect.left}px`);
      el.style.setProperty('--spot-y', `${clientY - rect.top}px`);
    });
  }

  return (
    <article ref={ref} id={id} onPointerMove={onPointerMove} className={clsx('tile tile-link spotlight', className)}>
      {children}
    </article>
  );
}

/** The tile's main link. It stretches over the whole tile. */
export function TileLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  return (
    <Link href={href} className={clsx('tile-target text-label no-underline', className)}>
      {children}
    </Link>
  );
}
