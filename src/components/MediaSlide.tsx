import { useEffect, useRef, useState } from "react";
import type { ProjectMedia } from "../data/cv";
import type { DiagramId } from "../data/diagrams";
import MermaidDiagram from "./MermaidDiagram";
import DeviceFrame from "./DeviceFrame";

/** how the stage should treat an item */
export function stageMode(item: ProjectMedia) {
  if (item.type === "diagram") return "sheet" as const;
  if (item.type === "embed") return "embed" as const;
  if (item.fit === "cover") return "cover" as const;
  return "contain" as const;
}

/**
 * Plays a muted loop only while `on` is true and the element is on screen.
 * When `on` is false (reduced motion) the video just sits paused with controls.
 */
function useInViewPlayback(on: boolean, src: string) {
  const ref = useRef<HTMLVideoElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || !on) return;
    // one callback can carry several entries while the panel animates open; the last one is current
    const io = new IntersectionObserver((entries) => setInView(entries[entries.length - 1].isIntersecting), {
      threshold: [0, 0.25],
    });
    io.observe(el);
    return () => io.disconnect();
  }, [on]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (on && inView) {
      // play() rejects if a pause lands first; that's fine, ignore it
      el.play().catch(() => {});
    } else {
      el.pause();
    }
    // src is a dep because a new src resets the element to paused
  }, [on, inView, src]);

  return ref;
}

/**
 * The blurred copy that sits behind the piece. Images reuse their own src,
 * videos use the poster when there is one, otherwise a still radial wash
 * (blurring a second live video would decode the file twice).
 */
export function SlideBackdrop({ item }: { item: ProjectMedia }) {
  const mode = stageMode(item);
  if (mode === "cover" || mode === "sheet") return null;
  if (mode === "embed") return <div className="absolute inset-0 bg-surface-2" />;

  const still = item.type === "video" ? item.poster : item.src;
  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
      {still ? (
        <img
          src={still}
          alt=""
          decoding="async"
          className="absolute inset-0 h-full w-full scale-125 object-cover opacity-60 blur-2xl saturate-150 sm:blur-3xl"
        />
      ) : (
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,color-mix(in_oklab,var(--color-ink)_22%,var(--color-surface-2)),var(--color-surface-2)_70%)]" />
      )}
      <div className="absolute inset-0 bg-surface/45" />
    </div>
  );
}

interface MediaSlideProps {
  item: ProjectMedia;
  /** false under reduced motion: videos get controls and never autoplay */
  autoplay: boolean;
  /** object-position override while the dev reposition overlay is open */
  position?: string;
}

/** One piece in the foreground of the stage, at its own shape. */
export default function MediaSlide({ item, autoplay, position }: MediaSlideProps) {
  const mode = stageMode(item);
  const videoRef = useInViewPlayback(autoplay && item.type === "video", item.src);

  if (mode === "sheet") {
    return <MermaidDiagram diagram={item.src as DiagramId} label={item.alt} />;
  }

  if (mode === "embed") {
    return (
      <iframe
        // 16:9 box that fits inside the stage both ways (the parent is a size container)
        className="aspect-video w-[min(100cqw,calc(100cqh*16/9))] border border-line"
        src={item.src}
        title={item.alt}
        loading="lazy"
        allow="encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
      />
    );
  }

  if (mode === "cover") {
    const pos = position ?? item.position;
    return item.type === "video" ? (
      <video
        ref={videoRef}
        className="absolute inset-0 h-full w-full object-cover"
        style={{ objectPosition: pos }}
        src={item.src}
        poster={item.poster}
        aria-label={item.alt}
        muted
        loop
        playsInline
        controls={!autoplay}
        preload={autoplay ? "auto" : "metadata"}
      />
    ) : (
      <img
        className="absolute inset-0 h-full w-full object-cover"
        style={{ objectPosition: pos }}
        src={item.src}
        alt={item.alt}
        draggable={false}
      />
    );
  }

  // contain: the element hugs the picture, so the hairline outlines the real edge.
  // inside a phone frame the screen fills the frame height instead
  const device = item.device === "mobile" || item.device === "desktop" ? item.device : null;
  const fg =
    device === "mobile"
      ? // 36px = frame edge (2+2) + bezel top 20 + bottom 12. cqh is a real length, so the width follows the ratio
        "block h-[calc(100cqh-36px)] w-auto max-w-none border border-line"
      : device === "desktop"
        ? "block h-auto max-h-full w-auto max-w-full"
        : "block h-auto max-h-full w-auto max-w-full border border-line";
  const el =
    item.type === "video" ? (
      <video
        ref={videoRef}
        className={fg}
        src={item.src}
        poster={item.poster}
        aria-label={item.alt}
        muted
        loop
        playsInline
        controls={!autoplay}
        preload={autoplay ? "auto" : "metadata"}
      />
    ) : (
      <img className={fg} src={item.src} alt={item.alt} draggable={false} />
    );

  if (!device) return el;
  return (
    <DeviceFrame device={device} label={device === "desktop" ? item.alt.split(":")[0] : undefined}>
      {el}
    </DeviceFrame>
  );
}
