"use client";

import { createContext, useContext, useState } from "react";
import { Ellipsis } from "lucide-react";

const Ctx = createContext<{ open: boolean; toggle: () => void; id: string } | null>(null);

/** A table row plus a full-width detail row under it, opened by an ExpandToggle placed anywhere inside the row. */
export function ExpandableRow({ id, cols, defaultOpen = false, detail, children }: {
  id: string; cols: number; defaultOpen?: boolean; detail: React.ReactNode; children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Ctx.Provider value={{ open, toggle: () => setOpen((o) => !o), id }}>
      {children}
      {open && (
        <tr id={id}>
          <td colSpan={cols} className="bg-ivory/70 px-3 py-3">
            {/* Zero width keeps a wide nested table from stretching the outer one; it scrolls inside instead. */}
            <div className="w-0 min-w-full">{detail}</div>
          </td>
        </tr>
      )}
    </Ctx.Provider>
  );
}

export function ExpandToggle({ label }: { label: string }) {
  const c = useContext(Ctx);
  if (!c) return null;
  return (
    <button
      type="button"
      onClick={c.toggle}
      aria-expanded={c.open}
      aria-controls={c.id}
      aria-label={label}
      title={label}
      className={`press inline-flex size-6 shrink-0 items-center justify-center rounded-full text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${
        c.open ? "bg-forest" : "bg-charcoal/45 hover:bg-forest"
      }`}
    >
      <Ellipsis aria-hidden className="size-4" />
    </button>
  );
}
