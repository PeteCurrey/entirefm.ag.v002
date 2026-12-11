'use client';

/**
 * COMMERCIAL EXCEPTIONS DESK — RESOLVE ACTION
 * ===========================================
 *   Resolve -> POST /api/admin/commercial/exceptions/[id]/resolve { notes }
 *
 * Notes are mandatory: the endpoint stores them in resolution_notes and they are
 * the only record of HOW the exception was dealt with, since resolving does not
 * touch the underlying quote, rate or PO.
 */

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, Loader2 } from 'lucide-react';

export function ResolveExceptionAction({
  exceptionId,
  detail,
}: {
  exceptionId: string;
  detail: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  const busy = loading || isPending;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!notes.trim()) {
      setError('Say how this exception was resolved — it is the only record.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/commercial/exceptions/${exceptionId}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: notes.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
      setOpen(false);
      setNotes('');
      startTransition(() => router.refresh());
    } catch (err: any) {
      setError(err?.message || 'Resolve failed');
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
          className="rounded bg-[#F7F7F6] px-2.5 py-1 text-[11px] font-normal text-[#566378] hover:bg-brand-electric hover:text-white disabled:opacity-40"
        >
          Resolve
        </button>
        {error && <span className="text-[10px] text-rose-600">{error}</span>}
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="w-64 space-y-2">
      <label htmlFor={`notes-${exceptionId}`} className="block text-[10px] text-[#566378]">
        How was this resolved?
      </label>
      <textarea
        id={`notes-${exceptionId}`}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        rows={2}
        autoFocus
        aria-describedby={`detail-${exceptionId}`}
        placeholder="e.g. Labour rate added to the 2026 commercial rate card."
        className="w-full rounded border border-[#E4E7ED] bg-white p-2 text-[11px] text-[#0b132b] placeholder:text-[#9A9A95] focus:border-[#FF7A00] focus:outline-none"
      />
      <span id={`detail-${exceptionId}`} className="sr-only">
        {detail}
      </span>
      {error && (
        <p className="flex items-start gap-1 text-[10px] text-rose-600">
          <AlertCircle className="mt-0.5 h-3 w-3 shrink-0" />
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            setNotes('');
            setError(null);
          }}
          className="rounded border border-[#E4E7ED] bg-white px-2.5 py-1 text-[11px] text-[#566378] hover:text-[#0b132b]"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-1.5 rounded bg-[#0b132b] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#0b132b]/90 disabled:opacity-40"
        >
          {busy && <Loader2 className="h-3 w-3 animate-spin" />}
          Confirm Resolve
        </button>
      </div>
    </form>
  );
}
