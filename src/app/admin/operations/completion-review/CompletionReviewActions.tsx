'use client';

/**
 * COMPLETION REVIEW — REPORT DECISION ACTIONS
 * ===========================================
 *   Accept Report  -> POST /api/admin/service-reports/[id]/review { decision: 'ACCEPTED' }
 *   Reject         -> POST /api/admin/service-reports/[id]/review { decision: 'REJECTED', reason }
 *
 * The accept action is labelled "Accept Report", not "Accept & Authorise Closure":
 * the endpoint records the review decision on the report and does not complete the
 * linked work order or release it for billing. Closure authorisation would need to
 * run through completeWorkOrder's evidence gate, which is a separate decision.
 */

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';

type Feedback = { kind: 'error' | 'success'; message: string } | null;

export function CompletionReviewActions({
  reportId,
  reportNumber,
}: {
  reportId: string;
  reportNumber: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');

  const busy = loading || isPending;

  async function submit(decision: 'ACCEPTED' | 'REJECTED', rejectionReason?: string) {
    setLoading(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/service-reports/${reportId}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision, reason: rejectionReason }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);

      setFeedback({ kind: 'success', message: data.message || 'Decision recorded.' });
      setRejecting(false);
      setReason('');
      startTransition(() => router.refresh());
    } catch (err: any) {
      setFeedback({ kind: 'error', message: err?.message || 'Action failed' });
    } finally {
      setLoading(false);
    }
  }

  const handleAccept = () => {
    if (!window.confirm(`Accept report ${reportNumber}? This records your review decision against the report.`)) {
      return;
    }
    submit('ACCEPTED');
  };

  const handleRejectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      setFeedback({ kind: 'error', message: 'A rejection reason is required for the audit trail.' });
      return;
    }
    submit('REJECTED', reason.trim());
  };

  return (
    <div className="space-y-3 pt-2">
      {feedback && (
        <div
          role="status"
          className={`flex items-start gap-2 rounded-lg border p-2.5 text-[11.5px] ${
            feedback.kind === 'error'
              ? 'border-red-200 bg-red-50 text-red-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
          }`}
        >
          {feedback.kind === 'error' ? (
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {rejecting && (
        <form onSubmit={handleRejectSubmit} className="space-y-2 rounded-lg border border-[#E4E7ED] bg-[#FBFBFA] p-3">
          <label htmlFor={`reject-${reportId}`} className="block text-[11px] text-[#566378]">
            Feedback for the engineer or contractor
          </label>
          <textarea
            id={`reject-${reportId}`}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={2}
            autoFocus
            placeholder="e.g. Asset photos missing for the replaced valve; signatory declaration not captured."
            className="w-full rounded border border-[#E4E7ED] bg-white p-2.5 text-[12px] text-[#0b132b] placeholder:text-[#9A9A95] focus:border-[#FF7A00] focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setRejecting(false);
                setReason('');
              }}
              className="rounded border border-[#E4E7ED] bg-white px-3 py-1.5 text-[11px] text-[#566378] hover:bg-[#FBFBFA] hover:text-[#0b132b]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded bg-red-600 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-red-700 disabled:opacity-40"
            >
              {busy && <Loader2 className="h-3 w-3 animate-spin" />}
              Confirm Rejection
            </button>
          </div>
        </form>
      )}

      {!rejecting && (
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={handleAccept}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-lg bg-green-700 px-4 py-2 text-xs font-normal text-white transition-colors hover:bg-green-600 disabled:opacity-40"
          >
            {busy && <Loader2 className="h-3 w-3 animate-spin" />}
            Accept Report
          </button>
          <button
            type="button"
            onClick={() => {
              setFeedback(null);
              setRejecting(true);
            }}
            disabled={busy}
            className="rounded-lg border border-red-300 bg-white px-4 py-2 text-xs font-normal text-red-700 transition-colors hover:bg-red-50 disabled:opacity-40"
          >
            Reject with Feedback
          </button>
        </div>
      )}
    </div>
  );
}
