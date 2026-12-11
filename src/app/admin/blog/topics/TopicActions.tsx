'use client';

/**
 * TOPIC OPPORTUNITY ACTIONS
 * =========================
 * All three map onto PATCH /api/admin/blog/topics/[id]:
 *   Approve        -> { _action: 'APPROVE' }  topic.status = APPROVED
 *   Generate Draft -> { _action: 'GENERATE' } creates a post via generateDraftFromTopic
 *   Reject         -> { _action: 'REJECT' }   topic.status = REJECTED
 *
 * Generate returns the new post, so we send the editor there rather than just refreshing.
 */

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

export function TopicActions({ topicId, title }: { topicId: string; title: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const busy = pendingAction !== null || isPending;

  async function run(action: 'APPROVE' | 'GENERATE' | 'REJECT') {
    if (action === 'REJECT' && !window.confirm(`Reject the topic "${title}"?`)) return;
    if (
      action === 'GENERATE' &&
      !window.confirm(`Generate an AI draft for "${title}"? The draft lands in the AI Draft Queue for review.`)
    ) {
      return;
    }

    setPendingAction(action);
    setError(null);
    try {
      const res = await fetch(`/api/admin/blog/topics/${topicId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ _action: action }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);

      // GENERATE returns the created post, not the topic.
      if (action === 'GENERATE' && data?.id) {
        router.push(`/admin/blog/${data.id}`);
        return;
      }
      startTransition(() => router.refresh());
    } catch (err: any) {
      setError(err?.message || 'Action failed');
    } finally {
      setPendingAction(null);
    }
  }

  const base = 'text-xs px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 disabled:opacity-40';

  return (
    <div className="pt-1">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => run('APPROVE')}
          disabled={busy}
          className={`${base} bg-emerald-800/40 text-emerald-300 hover:bg-emerald-700/40`}
        >
          {pendingAction === 'APPROVE' && <Loader2 className="h-3 w-3 animate-spin" />}✓ Approve
        </button>
        <button
          type="button"
          onClick={() => run('GENERATE')}
          disabled={busy}
          className={`${base} bg-blue-800/40 text-blue-300 hover:bg-blue-700/40`}
        >
          {pendingAction === 'GENERATE' && <Loader2 className="h-3 w-3 animate-spin" />}✏️ Generate Draft
        </button>
        <button
          type="button"
          onClick={() => run('REJECT')}
          disabled={busy}
          className={`${base} bg-zinc-800 text-zinc-400 hover:bg-zinc-700`}
        >
          {pendingAction === 'REJECT' && <Loader2 className="h-3 w-3 animate-spin" />}✕ Reject
        </button>
      </div>
      {error && <p className="mt-1.5 text-[10px] text-red-400">{error}</p>}
    </div>
  );
}
