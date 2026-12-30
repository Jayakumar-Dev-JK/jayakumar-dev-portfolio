import React, { useRef } from 'react';

// Two tabs that switch in place: no route change, nothing is lost. Arrow keys move between them.
export default function EditorTabs({ tabs, value, onChange, idPrefix = 'editor' }) {
  const refs = useRef([]);
  const move = (from, step) => {
    const next = (from + step + tabs.length) % tabs.length;
    onChange(tabs[next].id);
    refs.current[next]?.focus();
  };
  return (
    <div role="tablist" aria-label="Project editor" className="mb-5 flex gap-1 border-b border-admin-subtle">
      {tabs.map((tab, i) => {
        const selected = tab.id === value;
        return (
          <button
            key={tab.id}
            ref={(el) => (refs.current[i] = el)}
            id={`${idPrefix}-tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={`${idPrefix}-panel-${tab.id}`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') { e.preventDefault(); move(i, 1); }
              else if (e.key === 'ArrowLeft') { e.preventDefault(); move(i, -1); }
              else if (e.key === 'Home') { e.preventDefault(); move(0, 0); }
              else if (e.key === 'End') { e.preventDefault(); move(tabs.length - 1, 0); }
            }}
            className={`-mb-px h-10 border-b-2 px-4 text-sm font-medium focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-admin-accent ${
              selected ? 'border-admin-accent-bright text-admin-accent' : 'border-transparent text-admin-muted hover:text-admin-accent'
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
