import { useActiveRoom, rooms } from "../lib/rooms";

/**
 * Phone only: a row of small squares in a plate along the bottom of the screen,
 * one per section, like a breadcrumb. Sections passed are navy, the current one
 * is coral, the rest are outlined. No labels. On desktop the top nav already
 * shows the current section, so this stays hidden there. Each square links to its section.
 */
export default function SectionRail() {
  const active = useActiveRoom();
  const index = Math.max(
    0,
    rooms.findIndex((r) => r.id === active),
  );

  return (
    <nav aria-label="Sections" className="pointer-events-none fixed bottom-3 left-1/2 z-[45] -translate-x-1/2 md:hidden">
      <ol className="flex h-9 items-center gap-1.5 border border-line bg-surface px-2.5">
        {rooms.map((r, i) => {
          const on = i === index;
          const passed = i < index;
          return (
            <li key={r.id}>
              <a
                href={`#${r.id}`}
                aria-label={`${r.n} ${r.name}`}
                aria-current={on ? "location" : undefined}
                className="pointer-events-auto grid h-4 w-4 place-items-center"
              >
                <span
                  className={`block h-2.5 w-2.5 transition-colors duration-200 ${
                    on ? "bg-accent" : passed ? "bg-fg" : "border border-line-strong"
                  }`}
                />
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
