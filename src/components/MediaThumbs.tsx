import { useEffect, useRef } from "react";
import type { KeyboardEvent } from "react";
import { motion } from "framer-motion";
import type { ProjectMedia } from "../data/cv";

interface MediaThumbsProps {
  media: ProjectMedia[];
  index: number;
  onSelect: (i: number) => void;
  /** id base shared with the stage, also keys the sliding marker so two lists never share one */
  id: string;
  name: string;
  reduce: boolean;
}

const pad2 = (n: number) => String(n).padStart(2, "0");

function Thumb({ item, n }: { item: ProjectMedia; n: number }) {
  if (item.type === "diagram") {
    return (
      <span className="flex h-full w-full flex-col items-center justify-center bg-surface-2 font-label text-[10px] uppercase leading-tight tracking-[0.06em] text-fg-2">
        <span>Diagram</span>
        <span>{pad2(n)}</span>
      </span>
    );
  }
  if (item.type === "embed") {
    return (
      <span className="flex h-full w-full items-center justify-center bg-surface-2 font-label text-[10px] uppercase tracking-[0.06em] text-fg-2">
        Video
      </span>
    );
  }
  if (item.type === "video") {
    return (
      <span className="relative block h-full w-full bg-surface-2">
        {item.poster ? (
          <img src={item.poster} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
        ) : (
          // metadata only: the browser fetches just enough to paint a frame near the start
          <video src={`${item.src}#t=0.1`} preload="metadata" muted playsInline tabIndex={-1} className="pointer-events-none h-full w-full object-cover" />
        )}
        <span className="absolute inset-0 grid place-items-center">
          <span className="grid h-6 w-6 place-items-center border border-line-strong bg-surface text-fg">
            <svg width="8" height="10" viewBox="0 0 8 10" shapeRendering="crispEdges" fill="currentColor" aria-hidden="true">
              <path d="M0 0h2v1h2v1h2v1h2v4H6v1H4v1H2v1H0z" />
            </svg>
          </span>
        </span>
      </span>
    );
  }
  return <img src={item.src} alt="" loading="lazy" decoding="async" draggable={false} className="h-full w-full object-cover" />;
}

/**
 * The contact sheet under the stage, built as the tab list of an APG tabbed
 * carousel: roving tabindex, Left/Right move and select, Home/End jump.
 */
export default function MediaThumbs({ media, index, onSelect, id, name, reduce }: MediaThumbsProps) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const focusNext = useRef(false);

  // after a keyboard move, keep focus on the newly selected tab and keep it in view
  useEffect(() => {
    const el = refs.current[index];
    if (!el) return;
    if (focusNext.current) {
      el.focus({ preventScroll: true });
      focusNext.current = false;
    }
    // scroll the strip only, never the page (scrollIntoView would also move the window)
    const strip = el.parentElement;
    if (!strip) return;
    const left = el.offsetLeft - strip.offsetLeft;
    const right = left + el.offsetWidth;
    let to: number | null = null;
    if (left < strip.scrollLeft) to = left;
    else if (right > strip.scrollLeft + strip.clientWidth) to = right - strip.clientWidth;
    if (to !== null) strip.scrollTo({ left: to, behavior: reduce ? "auto" : "smooth" });
  }, [index, reduce]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const last = media.length - 1;
    let next: number | null = null;
    if (e.key === "ArrowRight") next = index === last ? 0 : index + 1;
    else if (e.key === "ArrowLeft") next = index === 0 ? last : index - 1;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = last;
    if (next === null) return;
    e.preventDefault();
    focusNext.current = true;
    onSelect(next);
  };

  return (
    <div
      role="tablist"
      aria-label={`Pieces for ${name}`}
      onKeyDown={onKeyDown}
      className="mt-2.5 flex snap-x gap-2 overflow-x-auto pb-1 sm:mt-3.5"
    >
      {media.map((m, i) => {
        const selected = i === index;
        return (
          <button
            key={`${m.src}-${i}`}
            ref={(el) => {
              refs.current[i] = el;
            }}
            id={`${id}-tab-${i}`}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={`${id}-slide`}
            aria-label={`${i + 1} of ${media.length}: ${m.alt}`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onSelect(i)}
            className={`relative h-14 w-20 shrink-0 snap-start overflow-hidden border transition-colors duration-150 ${
              selected ? "border-fg" : "border-line opacity-70 hover:border-line-strong hover:opacity-100"
            }`}
          >
            <Thumb item={m} n={i + 1} />
            {selected && (
              <motion.span
                layoutId={`${id}-marker`}
                transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 40 }}
                className="absolute inset-x-0 bottom-0 h-0.5 bg-fg"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
