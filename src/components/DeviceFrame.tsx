import type { ReactNode } from "react";

// stepped corners, same pixel language as .pixel-tile but sized for the frame
const step = (n: number) =>
  `polygon(0 ${n}px, ${n}px ${n}px, ${n}px 0, calc(100% - ${n}px) 0, calc(100% - ${n}px) ${n}px, 100% ${n}px, 100% calc(100% - ${n}px), calc(100% - ${n}px) calc(100% - ${n}px), calc(100% - ${n}px) 100%, ${n}px 100%, ${n}px calc(100% - ${n}px), 0 calc(100% - ${n}px))`;

/**
 * Opt-in chrome for a piece. "mobile" is a flat phone outline: a 2px
 * line-strong edge, a surface bezel and a speaker slot, with stepped corners.
 * "desktop" is a thin browser bar with a mono label. Only drawn for items
 * that set `device`; "auto" draws nothing.
 */
export default function DeviceFrame({
  device,
  label,
  children,
}: {
  device: "desktop" | "mobile";
  label?: string;
  children: ReactNode;
}) {
  if (device === "mobile") {
    return (
      // the screen inside sets the size (see MediaSlide), the frame just wraps it
      <div data-device="mobile" className="flex max-w-full bg-line-strong p-[2px]" style={{ clipPath: step(6) }}>
        <div className="relative flex min-h-0 flex-col bg-surface px-[7px] pb-3 pt-5" style={{ clipPath: step(4) }}>
          <span aria-hidden="true" className="absolute left-1/2 top-2 h-[3px] w-8 -translate-x-1/2 bg-line-strong" />
          <div className="flex">{children}</div>
        </div>
      </div>
    );
  }

  return (
    <div data-device="desktop" className="flex max-h-full max-w-full flex-col border border-line-strong bg-surface">
      <div aria-hidden="true" className="flex h-6 shrink-0 items-center gap-1.5 border-b border-line px-2">
        <span className="h-1.5 w-1.5 bg-line-strong" />
        <span className="h-1.5 w-1.5 bg-line-strong" />
        <span className="h-1.5 w-1.5 bg-line-strong" />
        {label && <span className="ml-2 truncate font-mono text-[10px] tracking-[0.1em] text-fg-2">{label}</span>}
      </div>
      <div className="flex min-h-0">{children}</div>
    </div>
  );
}
