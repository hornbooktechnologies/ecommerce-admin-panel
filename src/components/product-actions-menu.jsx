"use client";

import {useEffect, useId, useRef, useState} from "react";
import {EllipsisVertical} from "lucide-react";
import styles from "./product-actions-menu.module.css";

export function ProductActionsMenu({label, items}) {
  const id = useId(), anchor = useRef(null), panel = useRef(null);
  const [open, setOpen] = useState(false);

  function position() {
    const el = panel.current, button = anchor.current;
    if (!el?.matches(":popover-open") || !button) return;
    const box = button.getBoundingClientRect();
    const height = document.documentElement.clientHeight, width = document.documentElement.clientWidth;
    if (box.bottom < 0 || box.top > height) { el.hidePopover(); return; }
    const above = box.top - 12, below = height - box.bottom - 12;
    const flip = below < el.scrollHeight && above > below;
    el.style.maxHeight = Math.max(44, flip ? above : below) + "px";
    el.style.top = Math.max(6, flip ? box.top - el.offsetHeight - 5 : box.bottom + 5) + "px";
    el.style.left = Math.max(6, Math.min(box.right - el.offsetWidth, width - el.offsetWidth - 6)) + "px";
  }
  useEffect(() => {
    if (!open) return;
    function moved(event) { if (!panel.current?.contains(event.target)) position(); }
    window.addEventListener("resize", position);
    document.addEventListener("scroll", moved, true);
    return () => {
      window.removeEventListener("resize", position);
      document.removeEventListener("scroll", moved, true);
    };
  }, [open]);
  function show(last = false) {
    const el = panel.current;
    el.showPopover();
    position();
    (last ? el.lastElementChild : el.firstElementChild)?.focus({preventScroll:true});
  }
  function close() {
    panel.current?.hidePopover();
    anchor.current?.focus({preventScroll:true});
  }
  function keys(e) {
    const buttons = [...e.currentTarget.children];
    const i = buttons.indexOf(document.activeElement);
    if (e.key === "Tab") { close(); return; }
    if (e.key === "Escape") { e.preventDefault(); close(); return; }
    const next = {ArrowDown:(i+1)%buttons.length, ArrowUp:(i+buttons.length-1)%buttons.length,
      Home:0, End:buttons.length-1}[e.key];
    if (next !== undefined) { e.preventDefault(); buttons[next].focus(); }
  }
  return <>
    <button ref={anchor} type="button" className={styles.trigger} aria-label={label} title={label}
      aria-haspopup="menu" aria-controls={id} aria-expanded={open}
      popoverTarget={id} onClick={e=>{e.preventDefault(); if(panel.current.matches(":popover-open")) close(); else show();}}
      onKeyDown={e=>{if(["ArrowDown","ArrowUp"].includes(e.key)){e.preventDefault();show(e.key==="ArrowUp");}}}>
      <EllipsisVertical size={20} aria-hidden="true"/>
    </button>
    <div ref={panel} id={id} role="menu" aria-label={label} popover="auto" className={styles.menu}
      onToggle={e=>setOpen(e.currentTarget.matches(":popover-open"))} onKeyDown={keys}>
      {items.map(({label:text,icon:Icon,run,danger})=><button type="button" role="menuitem" tabIndex={-1}
        key={text} data-danger={danger || undefined} onClick={()=>{close();run();}}>
        <Icon size={16} aria-hidden="true"/>{text}
      </button>)}
    </div>
  </>;
}
