import { useEffect, useState } from "react";

// the floor plan: short label for the desktop bar, full room name for the menu sheet and the rail
export const rooms = [
  { id: "top", n: "00", short: "", name: "Entrance" },
  { id: "statement", n: "01", short: "Statement", name: "Statement" },
  { id: "work", n: "02", short: "Work", name: "Work Experience" },
  { id: "projects", n: "03", short: "Projects", name: "Projects" },
  { id: "materials", n: "04", short: "Materials", name: "Materials" },
  { id: "education", n: "05", short: "Education", name: "Education" },
  { id: "activities", n: "06", short: "Awards", name: "Activities and Awards" },
  { id: "visit", n: "07", short: "Visit", name: "Visit" },
];

/** Which room is in view, by watching a band across the upper middle of the screen. */
export function useActiveRoom() {
  const [active, setActive] = useState("top");
  useEffect(() => {
    const els = rooms.map((r) => document.getElementById(r.id)).filter((el): el is HTMLElement => !!el);
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: "-35% 0px -60% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return active;
}
