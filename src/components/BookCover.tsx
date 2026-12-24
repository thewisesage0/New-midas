import { useEffect, useState } from "react";

type BookCoverProps = { src: string | null; title: string; alt?: string; className?: string; eager?: boolean };

/** Shows the cover, or a plain titled cover when there's no image yet. */
export function BookCover({ src, title, alt = `Cover of ${title}`, className = "", eager = false }: BookCoverProps) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  if (!src || failed) {
    return (
      <div role="img" aria-label={alt || undefined} className={`flex h-full w-full flex-col items-center justify-center gap-3 overflow-hidden bg-[#0B1F4D] p-4 text-center text-white ${className}`}>
        <span className="font-luxury text-sm leading-snug">{title}</span>
        <span className="font-tech text-[11px] uppercase tracking-[0.14em] text-white/70">Yakira Springs</span>
      </div>
    );
  }
  return <img src={src} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" onError={() => setFailed(true)} className={`h-full w-full object-cover ${className}`} />;
}
