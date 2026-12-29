// Shared by the tools whose rows open in place and move as their scores change.
import React, { useLayoutEffect, useRef } from "react";
export const Chev = () => <svg className="rr-chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>;
// Moving a row in the page takes the keyboard focus off the field inside it. This puts it back where it was.
export function useKeepFocus() {
  const last = useRef(null);
  useLayoutEffect(() => { const e = last.current; if (e?.isConnected && document.activeElement === document.body) e.focus({ preventScroll: true }); });
  return { onFocusCapture: (e) => { last.current = e.target; }, onPointerDownCapture: () => { last.current = null; }, onBlurCapture: (e) => { if (e.relatedTarget) last.current = null; } };
}
