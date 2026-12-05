import { useEffect, useRef } from "react";

/**
 * A soft blur along the top and bottom of the viewport. Content scrolling under
 * an edge blurs in, and the blur fades away when you reach that end of the page
 * (so the first screen has no top blur and the last has no bottom blur).
 * The band's size, strength and falloff are set in index.css (.edge-blur).
 */
const SPAN = 140; // px of scroll over which an edge blurs in fully

export default function EdgeBlur() {
  const top = useRef<HTMLDivElement>(null);
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const t = Math.min(1, Math.max(0, y / SPAN));
      const b = max <= 0 ? 0 : Math.min(1, Math.max(0, (max - y) / SPAN));
      if (top.current) top.current.style.opacity = String(t);
      if (bottom.current) bottom.current.style.opacity = String(b);
    };

    const onChange = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onChange, { passive: true });
    window.addEventListener("resize", onChange);
    return () => {
      window.removeEventListener("scroll", onChange);
      window.removeEventListener("resize", onChange);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  const base =
    "edge-blur pointer-events-none fixed inset-x-0 z-40 opacity-0 transition-opacity duration-300 ease-out motion-reduce:transition-none";

  return (
    <>
      <div ref={top} aria-hidden="true" className={`${base} edge-blur-top top-0`} />
      <div ref={bottom} aria-hidden="true" className={`${base} edge-blur-bottom bottom-0`} />
    </>
  );
}
