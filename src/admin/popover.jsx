import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

// A floating panel anchored to a trigger button, drawn in a portal so a clipped parent (like a
// toolbar that never scrolls) cannot cut it off. Escape closes it and returns focus to the trigger;
// arrow keys, Home and End move between its buttons; outside click, scroll and resize close it.
//
//   <Popover label="Text style" renderTrigger={(p) => <button {...p}>…</button>}>
//     {(close) => <button onClick={close}>…</button>}
//   </Popover>
//
// `keepEditorFocus` stops the mouse from taking focus away from a text field that sits beside it.
export function Popover({ label, renderTrigger, children, keepEditorFocus = false, panelClassName = '' }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const triggerRef = useRef(null);
  const panelRef = useRef(null);
  const viaKeyboard = useRef(false);

  const close = useCallback((returnFocus = true) => {
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus({ preventScroll: true });
  }, []);

  useLayoutEffect(() => {
    if (!open || !triggerRef.current || !panelRef.current) return;
    const r = triggerRef.current.getBoundingClientRect();
    const { offsetWidth: w, offsetHeight: h } = panelRef.current;
    const below = r.bottom + 4 + h <= window.innerHeight - 8;
    setPos({
      left: Math.max(8, Math.min(r.left, window.innerWidth - w - 8)),
      top: below ? r.bottom + 4 : Math.max(8, r.top - h - 4),
    });
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    setTimeout(() => {
      if (viaKeyboard.current) panelRef.current?.querySelector('button, input, select')?.focus();
    }, 0);
    const outside = (e) => {
      if (!panelRef.current?.contains(e.target) && !triggerRef.current?.contains(e.target)) setOpen(false);
    };
    const away = () => setOpen(false);
    document.addEventListener('mousedown', outside);
    window.addEventListener('resize', away);
    window.addEventListener('scroll', away, true);
    return () => {
      document.removeEventListener('mousedown', outside);
      window.removeEventListener('resize', away);
      window.removeEventListener('scroll', away, true);
    };
  }, [open]);

  const onKeyDown = (e) => {
    const items = [...panelRef.current.querySelectorAll('button:not([disabled])')];
    const i = items.indexOf(document.activeElement);
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
    } else if (e.key === 'Tab') {
      close(false);
    } else if (['ArrowDown', 'ArrowRight'].includes(e.key) && items.length) {
      e.preventDefault();
      items[(i + 1) % items.length].focus();
    } else if (['ArrowUp', 'ArrowLeft'].includes(e.key) && items.length) {
      e.preventDefault();
      items[(i - 1 + items.length) % items.length].focus();
    } else if (e.key === 'Home' && items.length) {
      e.preventDefault();
      items[0].focus();
    } else if (e.key === 'End' && items.length) {
      e.preventDefault();
      items[items.length - 1].focus();
    }
  };

  const triggerProps = {
    ref: triggerRef,
    'aria-haspopup': 'menu',
    'aria-expanded': open,
    onClick: (e) => {
      viaKeyboard.current = e.detail === 0;
      setPos(null);
      setOpen((v) => !v);
    },
    onKeyDown: (e) => {
      if (e.key === 'ArrowDown' && !open) {
        e.preventDefault();
        viaKeyboard.current = true;
        setPos(null);
        setOpen(true);
      }
    },
    onMouseDown: keepEditorFocus ? (e) => e.preventDefault() : undefined,
  };

  return (
    <>
      {renderTrigger(triggerProps, open)}
      {open &&
        createPortal(
          <div
            ref={panelRef}
            role="menu"
            aria-label={label}
            onKeyDown={onKeyDown}
            onMouseDown={keepEditorFocus ? (e) => !e.target.closest('input, select') && e.preventDefault() : undefined}
            style={{ position: 'fixed', left: pos?.left ?? -9999, top: pos?.top ?? -9999 }}
            className={`z-[70] min-w-44 rounded-lg border border-admin-border bg-admin-app p-1 shadow-overlay ${panelClassName}`}
          >
            {children(() => close(true))}
          </div>,
          document.body
        )}
    </>
  );
}
