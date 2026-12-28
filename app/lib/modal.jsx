import React, { useEffect, useMemo, useRef } from "react";

// A pop-up on the site's own overlay code: Back and Escape close it, focus stays inside while it's open and goes
// back to the button that opened it. Whatever is typed lives in the page's state, so closing loses nothing.
export function Modal({ open, onClose, title, kicker, children, foot, step }) {
  const ref = useRef(null), id = useMemo(() => "dlg-" + Math.random().toString(36).slice(2, 8), []);
  const shut = useRef(onClose); shut.current = onClose;
  useEffect(() => {
    const d = ref.current; if (!d) return;
    const done = () => shut.current();
    d.addEventListener("close", done);
    return () => d.removeEventListener("close", done);
  }, []);
  useEffect(() => {
    const d = ref.current; if (!d) return;
    if (open && !d.open) { if (window.openModal) window.openModal(d, document.activeElement); else d.showModal(); }
    if (!open && d.open) d.close();
  }, [open]);
  // Each new step puts the cursor in its first box, so typing can start at once and a screen reader reads the step.
  useEffect(() => {
    const d = ref.current; if (!open || !d) return;
    const f = d.querySelector(".iv-dlg-body textarea, .iv-dlg-body input, .iv-dlg-body [aria-pressed=\"true\"], .iv-dlg-body .gd-opt") || d.querySelector(".iv-dlg-foot .primary");
    if (f) requestAnimationFrame(() => f.focus());
  }, [open, step]);
  return (
    <dialog ref={ref} className="modal iv-dlg" aria-labelledby={id}>
      {open && <>
        <div className="iv-dlg-top">
          {kicker && <p className="iv-kicker">{kicker}</p>}
          <h2 id={id}>{title}</h2>
          <button type="button" className="modal-x" aria-label="Close">×</button>
        </div>
        <div className="iv-dlg-body">{children}</div>
        {foot && <div className="iv-dlg-foot">{foot}</div>}
      </>}
    </dialog>
  );
}

