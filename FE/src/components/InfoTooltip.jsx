import { useRef, useState } from "react";
import { createPortal } from "react-dom";

// Renders the tooltip bubble into document.body (not inline) so it's never
// clipped by an ancestor's overflow — needed because the pipeline stage row
// this lives in is horizontally scrollable, and any scroll container also
// clips vertical overflow per the CSS overflow-x/-y computed-value rule.
export default function InfoTooltip({ text }) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState(null);
  const buttonRef = useRef(null);

  function show() {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    setCoords({ top: rect.top, left: rect.left + rect.width / 2 });
    setOpen(true);
  }

  function hide() {
    setOpen(false);
  }

  return (
    <span className="inline-flex">
      <button
        ref={buttonRef}
        type="button"
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        className="h-4 w-4 rounded-full border border-slate-300 text-slate-400 text-[10px] font-semibold leading-none flex items-center justify-center hover:border-sky-400 hover:text-sky-500 focus:border-sky-400 focus:text-sky-500 transition-colors outline-none"
        aria-label="What is this?"
      >
        i
      </button>
      {open &&
        coords &&
        createPortal(
          <div
            role="tooltip"
            style={{ top: coords.top, left: coords.left }}
            className="fixed z-50 -translate-x-1/2 -translate-y-[calc(100%+8px)] w-56 rounded-lg bg-slate-900 text-white text-xs leading-snug px-3 py-2 shadow-lg pointer-events-none"
          >
            {text}
            <span className="absolute left-1/2 -translate-x-1/2 top-full -mt-1 h-2 w-2 rotate-45 bg-slate-900" />
          </div>,
          document.body
        )}
    </span>
  );
}
