import React, { useId, useState } from 'react';

export default function AnimatedAccordion({ title, badge = null, defaultOpen = false, children }) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();

  return (
    <div className="bg-surface border border-outline rounded-lg overflow-hidden transition-colors duration-state-change hover:border-antique-gold/70">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className="w-full min-h-[52px] px-5 py-4 text-left flex items-center justify-between gap-4 font-title text-title-md text-on-surface hover:bg-surface-container-low/60"
      >
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          {badge && (
            <span className="font-label text-label-sm uppercase text-antique-gold-text shrink-0">{badge}</span>
          )}
          <span className="text-pretty">{title}</span>
        </div>
        <span
          className={`material-symbols-outlined text-primary shrink-0 transition-transform duration-300 ease-out motion-reduce:transition-none ${
            open ? 'rotate-180' : 'rotate-0'
          }`}
          aria-hidden="true"
        >
          expand_more
        </span>
      </button>
      <div
        id={panelId}
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${
          open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <div className="px-5 pb-5 pt-1 font-body text-body-md text-on-surface-muted border-t border-outline/60">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
