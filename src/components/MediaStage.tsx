import { useState } from "react";
import type { KeyboardEvent, PointerEvent as ReactPointerEvent, ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { PanInfo, Variants } from "framer-motion";
import type { ProjectMedia } from "../data/cv";
import { DUR, EASE, EASE_SOFT, SWIPE_OFFSET, SWIPE_VELOCITY } from "../lib/motion";
import Frame from "./Frame";
import MediaSlide, { SlideBackdrop, stageMode } from "./MediaSlide";
import MediaThumbs from "./MediaThumbs";

interface MediaStageProps {
  media: ProjectMedia[];
  name: string;
  /** left side of the frame caption, e.g. "No. 01 / Hackathon" */
  caption: ReactNode;
  /** unique base for ids, e.g. "project-wasteguide" */
  id: string;
}

const pad2 = (n: number) => String(n).padStart(2, "0");

function clampPercent(n: number) {
  return Math.min(100, Math.max(0, Math.round(n)));
}

// dev only: writes the focal point into cv.ts through the vite dev endpoint (keyed on alt)
async function saveMediaPosition(alt: string, position: string | null) {
  await fetch("/__set-media-position", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ alt, position }),
  });
}

// one box for every item: fixed height from sm up, 4:5 on phones. Width is the column.
const STAGE_SIZE = "aspect-[4/5] max-h-[70svh] sm:aspect-auto sm:h-[clamp(320px,60svh,600px)]";

// direction-aware swap: the new piece drifts in from the side it came from and
// settles out of a slight blur, the old one slides the other way and fades.
// With reduced motion both become a plain cut.
function slideVariants(reduce: boolean): Variants {
  if (reduce) {
    return {
      enter: { opacity: 1 },
      center: { opacity: 1, transition: { duration: 0 } },
      exit: { opacity: 0, transition: { duration: 0 } },
    };
  }
  return {
    enter: (dir: number) => ({ opacity: 0, x: 24 * dir, scale: 1.02, filter: "blur(8px)" }),
    center: {
      opacity: 1,
      x: 0,
      scale: 1,
      filter: "blur(0px)",
      transition: { duration: DUR.swapIn, ease: EASE_SOFT },
    },
    exit: (dir: number) => ({
      opacity: 0,
      x: -24 * dir,
      filter: "blur(4px)",
      transition: { duration: DUR.swapOut, ease: EASE_SOFT },
    }),
  };
}

/**
 * The media wall for an opened project. Every item sits on the same stage
 * (same width and height whatever the asset shape), contained at its own
 * shape over a blurred copy of itself. Diagrams are the exception: they
 * render as a sheet at their natural height so mermaid charts aren't squashed.
 * Navigation is the thumbnail strip (tabbed carousel), arrow keys on the
 * stage, and a horizontal swipe on the piece. Only the active slide is mounted.
 *
 * In dev only (`npm run dev`), items with fit: "cover" get a reposition
 * overlay: click the pencil, drag on the stage to set the focal point, Save
 * writes `position` into cv.ts (see vite.config.js). Contained items show
 * whole, so they have nothing to reposition. None of this ships in the build.
 */
export default function MediaStage({ media, name, caption, id }: MediaStageProps) {
  const reduce = !!useReducedMotion();
  // [index, direction], kept together so the exit animation knows which way to go
  const [[index, dir], setState] = useState<[number, number]>([0, 0]);
  const item = media[index];

  const [editing, setEditing] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!item) {
    return (
      <Frame caption={caption}>
        <div className={`flex w-full items-center justify-center border border-dashed border-line-strong bg-surface-2 ${STAGE_SIZE}`}>
          <div className="flex flex-col items-center gap-2 px-6 text-center">
            <span className="font-label text-label uppercase tracking-[0.06em] text-fg-2">Image coming soon</span>
            <span className="text-sm text-fg-2">{name}</span>
          </div>
        </div>
      </Frame>
    );
  }

  const many = media.length > 1;
  const go = (i: number, d?: number) => {
    const next = (i + media.length) % media.length;
    if (next === index) return;
    setEditing(false);
    setPending(null);
    setState([next, d ?? (next > index ? 1 : -1)]);
  };

  const onStageKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!many) return;
    if (e.key === "ArrowRight") go(index + 1, 1);
    else if (e.key === "ArrowLeft") go(index - 1, -1);
    else return;
    e.preventDefault();
  };

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -SWIPE_OFFSET || info.velocity.x < -SWIPE_VELOCITY) go(index + 1, 1);
    else if (info.offset.x > SWIPE_OFFSET || info.velocity.x > SWIPE_VELOCITY) go(index - 1, -1);
  };

  const mode = stageMode(item);
  const sheet = mode === "sheet";
  // diagrams scroll sideways on phones and iframes eat pointer events, so no swipe there
  const swipe = many && !editing && (mode === "contain" || mode === "cover");
  const canEdit = import.meta.env.DEV && mode === "cover";

  const startEditing = () => {
    setPending(item.position ?? "50% 50%");
    setEditing(true);
  };
  const stopEditing = () => {
    setEditing(false);
    setPending(null);
  };
  const dragFocus = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.buttons !== 1) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = clampPercent(((e.clientX - rect.left) / rect.width) * 100);
    const y = clampPercent(((e.clientY - rect.top) / rect.height) * 100);
    setPending(`${x}% ${y}%`);
  };
  const commit = async (position: string | null) => {
    setSaving(true);
    await saveMediaPosition(item.alt, position);
    setSaving(false);
    stopEditing();
  };
  const variants = slideVariants(reduce);

  return (
    <Frame
      caption={
        <>
          <span>{caption}</span>
          {many && (
            <span>
              {pad2(index + 1)} / {pad2(media.length)}
            </span>
          )}
          {/* announces the piece after a swipe or key press */}
          <span aria-live="polite" className="basis-full font-sans text-[13px] normal-case leading-snug tracking-normal text-fg-2">
            {item.alt}
          </span>
        </>
      }
    >
      <section aria-roledescription="carousel" aria-label={`${name}, media`}>
        <motion.div
          id={`${id}-slide`}
          data-stage
          role={many ? "tabpanel" : "group"}
          aria-roledescription="slide"
          aria-label={`${index + 1} of ${media.length}`}
          tabIndex={many ? 0 : undefined}
          onKeyDown={onStageKey}
          // only the sheet changes height, so only it gets a layout animation
          layout={sheet && !reduce ? "size" : false}
          transition={{ layout: { duration: 0.35, ease: EASE } }}
          className={`relative w-full overflow-hidden bg-surface-2 ${sheet ? "" : STAGE_SIZE}`}
        >
          {/* backdrop crossfades slower than the piece, so the glow lingers */}
          <AnimatePresence initial={false}>
            <motion.div
              key={`bd-${index}`}
              className="absolute inset-0"
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduce ? 0 : DUR.backdrop, ease: EASE }}
            >
              <SlideBackdrop item={item} />
            </motion.div>
          </AnimatePresence>

          {sheet ? (
            <AnimatePresence initial={false} mode="wait" custom={dir}>
              <motion.div
                key={index}
                data-fg
                className="relative"
                custom={dir}
                variants={variants}
                initial="enter"
                animate="center"
                exit="exit"
              >
                <MediaSlide item={item} autoplay={!reduce} />
              </motion.div>
            </AnimatePresence>
          ) : (
            <AnimatePresence initial={false} custom={dir}>
              <motion.div
                key={index}
                data-fg
                className={`absolute inset-0 flex items-center justify-center p-4 [container-type:size] sm:p-6 ${swipe ? "cursor-grab active:cursor-grabbing" : ""}`}
                custom={dir}
                variants={variants}
                initial="enter"
                animate="center"
                exit="exit"
                drag={swipe ? "x" : false}
                dragConstraints={{ left: 0, right: 0 }}
                // reduced motion: the swipe still steps, it just doesn't stretch
                dragElastic={reduce ? 0 : 0.25}
                dragSnapToOrigin
                onDragEnd={swipe ? onDragEnd : undefined}
              >
                <MediaSlide item={item} autoplay={!reduce} position={editing ? (pending ?? undefined) : undefined} />
              </motion.div>
            </AnimatePresence>
          )}

          {canEdit && editing && (
            // capture layer for the focal-point drag, above the piece
            <div className="absolute inset-0 cursor-crosshair" onPointerDown={dragFocus} onPointerMove={dragFocus} />
          )}
          {canEdit && !editing && (
            <button
              type="button"
              aria-label={`Reposition ${item.alt}`}
              onClick={startEditing}
              className="absolute left-3 top-3 flex h-8 w-8 items-center justify-center border border-line-strong bg-surface font-mono text-sm text-fg hover:border-fg"
            >
              ✥
            </button>
          )}
          {canEdit && editing && (
            <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
              <span className="bg-surface px-2 py-1 font-mono text-[10px] tracking-[0.15em] text-fg">{pending ?? item.position ?? "50% 50%"}</span>
              <div className="flex gap-2">
                {item.position && (
                  <button
                    type="button"
                    onClick={() => commit(null)}
                    disabled={saving}
                    className="bg-surface px-2 py-1 font-mono text-[10px] uppercase tracking-[0.15em] text-fg-2 hover:text-fg disabled:opacity-50"
                  >
                    Reset
                  </button>
                )}
                <button
                  type="button"
                  onClick={stopEditing}
                  disabled={saving}
                  className="bg-surface px-2 py-1 font-mono text-[10px] uppercase tracking-[0.15em] text-fg-2 hover:text-fg disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => commit(pending)}
                  disabled={saving}
                  className="bg-fg px-2 py-1 font-mono text-[10px] uppercase tracking-[0.15em] text-bg disabled:opacity-50"
                >
                  {saving ? "Saving…" : "Save"}
                </button>
              </div>
            </div>
          )}
        </motion.div>

        {many && <MediaThumbs media={media} index={index} onSelect={(i) => go(i)} id={id} name={name} reduce={reduce} />}
      </section>
    </Frame>
  );
}
