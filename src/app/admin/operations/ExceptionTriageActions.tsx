'use client';

/**
 * LIVE CONTROL CENTRE — EXCEPTION TRIAGE ACTION
 * =============================================
 *   Acknowledge -> POST /api/admin/operational-exceptions/[id]/triage { action: 'ACKNOWLEDGE' }
 *   Resolve     -> POST /api/admin/operational-exceptions/[id]/triage { action: 'RESOLVE', notes }
 *
 * Acknowledging takes ownership; resolving closes the exception. Neither touches
 * the underlying work order, SLA clock or billing — see triageOperationalException.
 */

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

export function ExceptionTriageActions({
  exceptionId,
  status,
}: {
  exceptionId: string;
  status: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState('');

  const busy = loading || isPending;
  const canAcknowledge = status === 'ACTIVE';

  async function send(action: 'ACKNOWLEDGE' | 'RESOLVE', resolutionNotes?: string) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/operational-exceptions/${exceptionId}/triage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, notes: resolutionNotes }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
      setOpen(false);
      setNotes('');
      startTransition(() => router.refresh());
    } catch (err: any) {
      setError(err?.message || 'Triage failed');
    } finally {
      setLoading(false);
    }
  }

  if (!open) {
    return (
      <div className="flex flex-col items-end gap-1">
        <button
          type="button"
          onClick={() => {
            setError(null);
            setOpen(true);
          }}
          disabled={busy}
          className="rounded border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-light text-zinc-200 hover:bg-zinc-700 disabled:opacity-40"
        >
          Triage
        </button>
        {error && <span className="text-[10px] text-red-400">{error}</span>}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <textarea
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        rows={2}
        autoFocus
        aria-label="Triage notes"
        placeholder="Optional notes (recorded against the exception)"
        className="w-56 rounded border border-zinc-700 bg-zinc-950 p-2 text-[11px] text-zinc-200 placeholder:text-zinc-600 focus:border-brand-electric focus:outline-none"
      />
      <div className="flex items-center gap-1.5">
        {busy && <Loader2 className="h-3 w-3 animate-spin text-zinc-400" />}
        {canAcknowledge && (
          <button
            type="button"
            onClick={() => send('ACKNOWLEDGE', notes.trim() || undefined)}
            disabled={busy}
            className="rounded bg-amber-700 px-2.5 py-1 text-[11px] font-light text-white hover:bg-amber-600 disabled:opacity-40"
          >
            Acknowledge
          </button>
        )}
        <button
          type="button"
          onClick={() => send('RESOLVE', notes.trim() || undefined)}
          disabled={busy}
          className="rounded bg-emerald-700 px-2.5 py-1 text-[11px] font-light text-white hover:bg-emerald-600 disabled:opacity-40"
        >
          Resolve
        </button>
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            setNotes('');
            setError(null);
          }}
          className="rounded border border-zinc-700 px-2.5 py-1 text-[11px] font-light text-zinc-400 hover:text-zinc-200"
        >
          Cancel
        </button>
      </div>
      {error && <span className="text-[10px] text-red-400">{error}</span>}
    </div>
  );
}
