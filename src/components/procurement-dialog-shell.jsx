"use client";
import {useEffect} from "react";
import {createPortal} from "react-dom";

export function useDialog(open, onClose, ref, disabled = false) {
  useEffect(() => {
    if (!open) return undefined;
    const previous = document.body.style.overflow; document.body.style.overflow = "hidden";
    const keydown = (event) => {
      if (event.key === "Escape" && !disabled) onClose();
      if (event.key !== "Tab") return;
      const items = [...(ref.current?.querySelectorAll("button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])") || [])];
      if (!items.length) return; const first = items[0]; const last = items.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", keydown);
    requestAnimationFrame(() => ref.current?.querySelector("input, select, button")?.focus());
    return () => { document.body.style.overflow = previous; window.removeEventListener("keydown", keydown); };
  }, [disabled, onClose, open, ref]);
}

export function Dialog({ children }) { return typeof document === "undefined" ? null : createPortal(children, document.body); }
export function ErrorState({ children }) { return children ? <div className="inline-state inline-state-error" role="alert">{children}</div> : null; }
