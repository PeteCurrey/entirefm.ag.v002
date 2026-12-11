'use client';

/**
 * AI DRAFT QUEUE ACTIONS
 * ======================
 * Both map onto PATCH /api/admin/blog/posts/[id] with _action 'STATUS':
 *   Approve & Schedule -> { status: 'SCHEDULED', scheduledAt }
 *   Reject             -> { status: 'ARCHIVED' }
 *
 * Scheduling needs a date, so Approve opens a datetime field rather than
 * guessing one — updatePostStatus only records scheduledAt when it is supplied,
 * so a blank date would mark the post SCHEDULED with no date attached.
 *
 * There is no REJECTED value in BlogPostStatus, so Reject archives the post.
 * That takes it out of the queue; the confirm prompt says so.
 */

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

function defaultSchedule(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(9, 0, 0, 0);
  // datetime-local wants local time with no zone suffix.
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function AiQueueActions({ postId, title }: { postId: string; title: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [scheduling, setScheduling] = useState(false);
  const [when, setWhen] = useState(defaultSchedule);

  const busy = pendingAction !== null || isPending;

  async function patch(action: string, body: Record<string, unknown>) {
    setPendingAction(action);
    setError(null);
    try {
      const res = await fetch(`/api/admin/blog/posts/${postId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ _action: 'STATUS', ...body }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
      setScheduling(false);
      startTransition(() => router.refresh());
    } catch (err: any) {
      setError(err?.message || 'Action failed');
    } finally {
      setPendingAction(null);
    }
  }

  function confirmSchedule(e: React.FormEvent) {
    e.preventDefault();
    if (!when) {
      setError('Pick a publication date and time.');
      return;
    }
    patch('SCHEDULE', { status: 'SCHEDULED', scheduledAt: new Date(when).toISOString() });
  }

  function reject() {
    if (!window.confirm(`Reject "${title}"? It is archived and leaves this queue.`)) return;
    patch('REJECT', { status: 'ARCHIVED' });
  }

  if (scheduling) {
    return (
      <form onSubmit={confirmSchedule} className="mt-4 flex flex-wrap items-center gap-2">
        <label htmlFor={`when-${postId}`} className="text-xs text-zinc-400">
          Publish at
        </label>
        <input
          id={`when-${postId}`}
          type="datetime-local"
          value={when}
          onChange={(e) => setWhen(e.target.value)}
          className="rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-xs text-zinc-200 focus:border-emerald-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800/40 px-3 py-1.5 text-xs text-emerald-300 hover:bg-emerald-700/40 disabled:opacity-40"
        >
          {busy && <Loader2 className="h-3 w-3 animate-spin" />}
          Confirm Schedule
        </button>
        <button
          type="button"
          onClick={() => {
            setScheduling(false);
            setError(null);
          }}
          className="rounded-lg bg-zinc-800 px-3 py-1.5 text-xs text-zinc-400 hover:bg-zinc-700"
        >
          Cancel
        </button>
        {error && <span className="text-[10px] text-red-400">{error}</span>}
      </form>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError(null);
          setScheduling(true);
        }}
        disabled={busy}
        className="rounded-lg bg-emerald-800/40 px-3 py-1.5 text-xs text-emerald-300 hover:bg-emerald-700/40 disabled:opacity-40"
      >
        Approve &amp; Schedule
      </button>
      <button
        type="button"
        onClick={reject}
        disabled={busy}
        className="inline-flex items-center gap-1.5 rounded-lg bg-red-900/30 px-3 py-1.5 text-xs text-red-400 hover:bg-red-900/50 disabled:opacity-40"
      >
        {pendingAction === 'REJECT' && <Loader2 className="h-3 w-3 animate-spin" />}
        Reject
      </button>
      {error && <span className="text-[10px] text-red-400">{error}</span>}
    </>
  );
}
