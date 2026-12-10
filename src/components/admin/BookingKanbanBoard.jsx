import React, { useState } from 'react';
import { Link } from 'react-router-dom';

const KANBAN_COLUMNS = [
  { id: 'New', label: 'New', accent: 'border-antique-gold bg-gold-container/30' },
  { id: 'Contacted', label: 'Contacted', accent: 'border-info/50 bg-info-container/25' },
  { id: 'Confirmed', label: 'Confirmed', accent: 'border-success/50 bg-success-container/25' },
  { id: 'Pre-Pleating', label: 'Pre-Pleating', accent: 'border-primary/40 bg-primary-container/25' },
  { id: 'Ready for Pickup', label: 'Ready for Pickup', accent: 'border-antique-gold bg-gold-container/40' },
  { id: 'Completed', label: 'Completed', accent: 'border-outline-strong bg-surface-container' },
];

export default function BookingKanbanBoard({
  rows = [],
  onMoveStatus,
  busyRef = '',
}) {
  const [dragRef, setDragRef] = useState('');
  const [overCol, setOverCol] = useState('');

  const handleDrop = (e, targetStatus) => {
    e.preventDefault();
    const droppedRef = e.dataTransfer.getData('text/plain') || dragRef;
    setOverCol('');
    setDragRef('');
    if (!droppedRef) return;
    const item = rows.find((r) => r.ref === droppedRef);
    if (!item || item.status === targetStatus) return;
    onMoveStatus?.(droppedRef, targetStatus, item);
  };

  return (
    <div className="overflow-x-auto pb-3">
      <div className="grid grid-flow-col auto-cols-[minmax(265px,1fr)] gap-4 min-w-[1100px]">
        {KANBAN_COLUMNS.map((col) => {
          const cards = rows.filter((r) =>
            col.id === 'Pre-Pleating'
              ? r.status === 'Pre-Pleating' || r.status === 'In Progress'
              : r.status === col.id
          );
          const isOver = overCol === col.id;

          return (
            <div
              key={col.id}
              onDragOver={(e) => {
                e.preventDefault();
                if (overCol !== col.id) setOverCol(col.id);
              }}
              onDragLeave={() => {
                if (overCol === col.id) setOverCol('');
              }}
              onDrop={(e) => handleDrop(e, col.id)}
              className={`rounded-lg border p-3 flex flex-col gap-3 min-h-[420px] transition-colors ${
                isOver ? 'border-primary bg-silk-warm/70 ring-2 ring-primary/25' : 'border-outline bg-surface-container-low'
              }`}
            >
              <div className={`rounded-md border px-3 py-2 flex items-center justify-between ${col.accent}`}>
                <span className="font-label text-label-md text-on-surface">{col.label}</span>
                <span className="font-mono text-[12px] text-primary font-semibold tabular-nums">
                  {cards.length}
                </span>
              </div>

              <div className="flex flex-col gap-2.5 flex-1">
                {cards.length === 0 ? (
                  <div className="flex-1 rounded border border-dashed border-outline flex items-center justify-center p-4 text-center">
                    <span className="font-body text-[12px] text-on-surface-muted">
                      Drop booking here
                    </span>
                  </div>
                ) : (
                  cards.map((b) => (
                    <article
                      key={b.ref}
                      draggable
                      onDragStart={(e) => {
                        setDragRef(b.ref);
                        e.dataTransfer.setData('text/plain', b.ref);
                        e.dataTransfer.effectAllowed = 'move';
                      }}
                      onDragEnd={() => {
                        setDragRef('');
                        setOverCol('');
                      }}
                      className={`bg-surface border border-outline rounded-md p-3 flex flex-col gap-2 cursor-grab active:cursor-grabbing hover:border-antique-gold transition-all ${
                        busyRef === b.ref ? 'opacity-60 pointer-events-none' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[12px] text-primary font-semibold tabular-nums">
                          {b.ref}
                        </span>
                        <span className="font-mono text-[11px] text-on-surface-muted tabular-nums">
                          {b.date || 'Date TBD'}
                        </span>
                      </div>

                      <div className="min-w-0">
                        <p className="font-title text-body-md font-semibold text-on-surface truncate">
                          {b.name}
                        </p>
                        <p className="font-body text-[12px] text-on-surface-muted truncate">
                          {b.service} · {b.qtyLabel || b.time || 'Standard'}
                        </p>
                      </div>

                      {b.assignedArtist && (
                        <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-silk-warm text-primary font-label text-[11px] self-start">
                          <span className="material-symbols-outlined text-[13px]" aria-hidden="true">person</span>
                          <span className="truncate max-w-[170px]">{b.assignedArtist}</span>
                        </div>
                      )}

                      <div className="pt-2 border-t border-outline/70 flex flex-col gap-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] text-on-surface-muted tabular-nums">
                            {b.quotedAmount ? `₹${Number(String(b.quotedAmount).replace(/\D/g, '') || 0).toLocaleString('en-IN')}` : 'Quote pending'}
                          </span>
                          <Link
                            to={`/admin/booking-details?ref=${encodeURIComponent(b.ref)}`}
                            className="min-h-[44px] px-2 -my-2 inline-flex items-center font-label text-[12px] text-primary hover:underline"
                          >
                            Manage
                          </Link>
                        </div>
                        <label className="sr-only" htmlFor={`kanban-move-${b.ref}`}>
                          Move {b.ref} to stage
                        </label>
                        <select
                          id={`kanban-move-${b.ref}`}
                          aria-label={`Stage for ${b.ref}`}
                          value={col.id}
                          disabled={busyRef === b.ref}
                          onChange={(e) => {
                            const nextCol = e.target.value;
                            if (nextCol && nextCol !== col.id) onMoveStatus?.(b.ref, nextCol, b);
                          }}
                          className="w-full min-h-[36px] px-2 rounded border border-outline bg-surface-container-low font-label text-[11px] text-on-surface"
                        >
                          {KANBAN_COLUMNS.map((c) => (
                            <option key={c.id} value={c.id}>
                              Stage: {c.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </article>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
