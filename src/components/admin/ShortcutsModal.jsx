import React from 'react';
import ModalDialog from '../common/ModalDialog';

const SHORTCUT_GROUPS = [
  {
    title: 'Global Admin Navigation',
    items: [
      { keys: ['Ctrl / ⌘', 'K'], desc: 'Open Quick Search & Command Palette' },
      { keys: ['?'], desc: 'Open or close this Keyboard Shortcuts guide' },
      { keys: ['Esc'], desc: 'Close active modal, drawer, or palette' },
    ],
  },
  {
    title: 'Tables, Kanban & Lookbook CMS',
    items: [
      { keys: ['↑', '↓'], desc: 'Navigate results inside Command Palette' },
      { keys: ['Enter'], desc: 'Open highlighted booking or admin route' },
      { keys: ['Drag'], desc: 'Move booking cards across Kanban columns or reorder CMS gallery photos' },
    ],
  },
];

export default function ShortcutsModal({ open, onClose }) {
  return (
    <ModalDialog open={open} onClose={onClose} titleId="shortcuts-modal-title" maxWidthClass="max-w-xl">
      <div className="flex items-center justify-between border-b border-outline pb-3">
        <div>
          <span className="font-label text-[11px] uppercase tracking-[0.18em] text-antique-gold-text block">
            Power-User Reference
          </span>
          <h2 id="shortcuts-modal-title" className="font-headline text-headline-md text-on-surface">
            Admin Keyboard Shortcuts
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close keyboard shortcuts"
          className="w-11 h-11 rounded border border-outline flex items-center justify-center text-on-surface-muted hover:text-primary"
        >
          <span className="material-symbols-outlined" aria-hidden="true">close</span>
        </button>
      </div>

      <div className="flex flex-col gap-5 py-1">
        {SHORTCUT_GROUPS.map((grp) => (
          <div key={grp.title} className="flex flex-col gap-2.5">
            <h3 className="font-label text-label-sm uppercase tracking-wider text-antique-gold-text">
              {grp.title}
            </h3>
            <div className="flex flex-col divide-y divide-outline border border-outline rounded-lg bg-surface-container-low">
              {grp.items.map((item) => (
                <div key={item.desc} className="px-4 py-2.5 flex items-center justify-between gap-4">
                  <span className="font-body text-body-sm text-on-surface">{item.desc}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    {item.keys.map((k) => (
                      <kbd
                        key={k}
                        className="px-2 py-0.5 rounded border border-outline-strong bg-surface font-mono text-[11px] text-primary"
                      >
                        {k}
                      </kbd>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </ModalDialog>
  );
}
