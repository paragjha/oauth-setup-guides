"use client";

import { useEffect, useRef, useState } from "react";

function host(website: string) {
  try { return new URL(website).hostname; } catch { return ""; }
}

// Brand mark from Simple Icons, then the site's favicon, then a monogram.
export function AppLogo({ slug, name, website, size = 40 }: { slug: string; name: string; website: string; size?: number }) {
  const h = host(website);
  const sources = [`https://cdn.simpleicons.org/${slug}`, ...(h ? [`https://www.google.com/s2/favicons?domain=${h}&sz=128`] : [])];
  const [i, setI] = useState(0);
  const img = useRef<HTMLImageElement>(null);

  // An image that failed before hydration may not fire onError; both paths advance at most once per source.
  useEffect(() => {
    const el = img.current;
    if (el && el.complete && el.naturalWidth === 0) setI((n) => (n === i ? i + 1 : n));
  }, [i]);

  const inner = Math.round(size * 0.58);
  return (
    <span
      className="inline-flex items-center justify-center rounded-xl shrink-0 border border-[var(--hg-color-border)]"
      style={{ width: size, height: size, background: "var(--tint-logo-bg)" }}
    >
      {i < sources.length ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img ref={img} key={sources[i]} src={sources[i]} alt="" width={inner} height={inner} onError={() => setI((n) => (n === i ? i + 1 : n))} />
      ) : (
        <span className="font-semibold text-[var(--hg-color-ink)]" style={{ fontSize: size * 0.42 }} aria-hidden="true">
          {name.charAt(0).toUpperCase()}
        </span>
      )}
    </span>
  );
}
