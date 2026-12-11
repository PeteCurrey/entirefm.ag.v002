'use client';

/**
 * ASSET REVIEW DESK — INTERACTIVE REVIEW QUEUE
 * ============================================
 * Wires the review actions to their canonical endpoints:
 *   Verify         -> POST /api/admin/asset-candidates/[id]/verify
 *   Reject         -> POST /api/admin/asset-candidates/[id]/reject   { reason }
 *   Merge          -> POST /api/admin/asset-duplicates/[id]/resolve  { resolution: 'MERGED' }
 *   Keep Separate  -> POST /api/admin/asset-duplicates/[id]/resolve  { resolution: 'DISMISSED_SEPARATE' }
 *
 * Verifying promotes a candidate into an authoritative asset record and
 * rejecting is an audited decision, so both destructive-by-consequence actions
 * confirm before they fire. Rejection requires a reason because
 * rejectAssetCandidate persists it to the audit trail.
 */

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import type { AssetCandidate, AssetDuplicate } from '@/server/ppm';
import { EmptyState } from '@/components/admin/EmptyState';

const SOURCE_COLOURS: Record<string, string> = {
  FIELD_DISCOVERY: 'bg-blue-50 text-blue-700 border border-blue-200',
  SPREADSHEET_IMPORT: 'bg-brand-tint-50 text-brand-electric-ink border border-brand-tint-200',
  DOCUMENT_EXTRACTION: 'bg-amber-50 text-amber-700 border border-amber-200',
  COBIE_IMPORT: 'bg-brand-tint-50 text-brand-electric-ink border border-brand-tint-200',
  MANUAL: 'bg-[#F7F7F6] text-[#566378] border border-[#E4E7ED]',
};

const STATUS_COLOURS: Record<string, string> = {
  PENDING: 'bg-amber-50 text-amber-700 border border-amber-200',
  VERIFIED: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  REJECTED: 'bg-red-50 text-red-700 border border-red-200',
  MERGED: 'bg-[#F7F7F6] text-[#566378] border border-[#E4E7ED]',
};

const BADGE_BASE = 'rounded px-2 py-0.5 font-normal text-[10px]';
const TH = 'px-5 py-3';

type Feedback = { kind: 'error' | 'success'; message: string } | null;

export function AssetReviewClient({
  candidates,
  duplicates,
}: {
  candidates: AssetCandidate[];
  duplicates: AssetDuplicate[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  // Tracks the row currently in flight, so only its own controls spin.
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const busy = busyId !== null || isPending;

  async function post(url: string, body?: unknown): Promise<any> {
    const res = await fetch(url, {
      method: 'POST',
      ...(body === undefined
        ? {}
        : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    });
    // Error routes return JSON, but a 401 from the middleware gate or a crash
    // may not — never let a parse failure masquerade as success.
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
    return data;
  }

  function run(id: string, action: () => Promise<string>) {
    setBusyId(id);
    setFeedback(null);
    (async () => {
      try {
        const message = await action();
        setFeedback({ kind: 'success', message });
        startTransition(() => router.refresh());
      } catch (err: any) {
        setFeedback({ kind: 'error', message: err?.message || 'Action failed' });
      } finally {
        setBusyId(null);
      }
    })();
  }

  const handleVerify = (c: AssetCandidate) => {
    if (!window.confirm(`Verify "${c.proposed_name}"? This creates an authoritative asset record.`)) return;
    run(c.id, async () => {
      const data = await post(`/api/admin/asset-candidates/${c.id}/verify`);
      return data.assetId
        ? `"${c.proposed_name}" verified — asset ${data.assetId} created.`
        : `"${c.proposed_name}" verified.`;
    });
  };

  const handleRejectSubmit = (c: AssetCandidate, e: React.FormEvent) => {
    e.preventDefault();
    const reason = rejectReason.trim();
    if (!reason) {
      setFeedback({ kind: 'error', message: 'A rejection reason is required for the audit trail.' });
      return;
    }
    run(c.id, async () => {
      await post(`/api/admin/asset-candidates/${c.id}/reject`, { reason });
      setRejectingId(null);
      setRejectReason('');
      return `"${c.proposed_name}" rejected.`;
    });
  };

  const handleResolve = (d: AssetDuplicate, resolution: 'MERGED' | 'DISMISSED_SEPARATE') => {
    const label = resolution === 'MERGED' ? 'Merge' : 'Keep separate';
    if (!window.confirm(`${label} this duplicate pair? This resolution is recorded against the asset records.`)) return;
    run(d.id, async () => {
      await post(`/api/admin/asset-duplicates/${d.id}/resolve`, { resolution });
      return resolution === 'MERGED'
        ? 'Duplicate pair merged.'
        : 'Duplicate pair kept separate.';
    });
  };

  return (
    <div className="space-y-10">
      {feedback && (
        <div
          role="status"
          className={`flex items-start gap-2 rounded-lg border p-3 text-[12px] ${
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

      {/* Summary bar */}
      <div className="flex gap-4">
        <div className="rounded-lg border border-[#E4E7ED] bg-white shadow-sm px-5 py-4 text-center">
          <div className="text-2xl font-extralight text-[#0b132b]">{candidates.length}</div>
          <div className="mt-1 text-[11px] text-[#9A9A95] uppercase tracking-wider">Candidates Pending</div>
        </div>
        <div className="rounded-lg border border-[#E4E7ED] bg-white shadow-sm px-5 py-4 text-center">
          <div className="text-2xl font-extralight text-[#0b132b]">{duplicates.length}</div>
          <div className="mt-1 text-[11px] text-[#9A9A95] uppercase tracking-wider">Duplicates Pending</div>
        </div>
      </div>

      {/* Asset Candidates */}
      <div>
        <h2 className="mb-4 font-medium text-[11px] uppercase tracking-widest text-[#9A9A95]">
          Asset Candidates
        </h2>
        {candidates.length > 0 ? (
          <div className="overflow-x-auto rounded-lg border border-[#E4E7ED] bg-white shadow-sm">
            <table className="w-full min-w-[56rem] border-collapse text-left text-[12.5px]">
              <thead>
                <tr className="border-b border-[#E4E7ED] font-medium text-[10.5px] uppercase tracking-wider text-[#9A9A95]">
                  <th className={TH}>Proposed Name</th>
                  <th className={TH}>Category</th>
                  <th className={TH}>Manufacturer</th>
                  <th className={TH}>Source</th>
                  <th className={TH}>Confidence</th>
                  <th className={TH}>Status</th>
                  <th className={TH}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7ED]">
                {candidates.map((c) => {
                  const rowBusy = busyId === c.id;
                  return (
                    <React.Fragment key={c.id}>
                      <tr className="text-[#566378] hover:bg-[#FBFBFA]">
                        <td className="px-5 py-4 font-light text-[#0b132b]">{c.proposed_name}</td>
                        <td className="px-5 py-4">{c.proposed_category || '—'}</td>
                        <td className="px-5 py-4">{c.proposed_manufacturer || '—'}</td>
                        <td className="px-5 py-4">
                          <span
                            className={`${BADGE_BASE} ${
                              SOURCE_COLOURS[c.source_type] ?? 'bg-[#F7F7F6] text-[#566378] border border-[#E4E7ED]'
                            }`}
                          >
                            {c.source_type.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="px-5 py-4 font-normal text-[11px]">
                          {Math.round(c.confidence_score * 100)}%
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`${BADGE_BASE} ${
                              STATUS_COLOURS[c.status] ?? 'bg-[#F7F7F6] text-[#566378] border border-[#E4E7ED]'
                            }`}
                          >
                            {c.status}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            {rowBusy && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#9A9A95]" />}
                            <button
                              type="button"
                              onClick={() => handleVerify(c)}
                              disabled={busy}
                              className="text-[11px] font-medium text-emerald-700 hover:text-emerald-800 hover:underline disabled:opacity-40 disabled:no-underline"
                            >
                              Verify
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setFeedback(null);
                                setRejectReason('');
                                setRejectingId(rejectingId === c.id ? null : c.id);
                              }}
                              disabled={busy}
                              className="text-[11px] font-medium text-red-700 hover:text-red-800 hover:underline disabled:opacity-40 disabled:no-underline"
                            >
                              Reject
                            </button>
                          </div>
                        </td>
                      </tr>

                      {rejectingId === c.id && (
                        <tr className="bg-[#FBFBFA]">
                          <td colSpan={7} className="px-5 py-4">
                            <form
                              onSubmit={(e) => handleRejectSubmit(c, e)}
                              className="flex flex-wrap items-center gap-2"
                            >
                              <label
                                htmlFor={`reject-reason-${c.id}`}
                                className="text-[11px] text-[#566378]"
                              >
                                Rejection reason
                              </label>
                              <input
                                id={`reject-reason-${c.id}`}
                                value={rejectReason}
                                onChange={(e) => setRejectReason(e.target.value)}
                                autoFocus
                                placeholder="e.g. Duplicate of existing AHU-04; extracted from superseded drawing."
                                className="min-w-[22rem] flex-1 rounded border border-[#E4E7ED] bg-white px-2.5 py-1.5 text-[12px] text-[#0b132b] placeholder:text-[#9A9A95] focus:border-[#FF7A00] focus:outline-none"
                              />
                              <button
                                type="submit"
                                disabled={busy}
                                className="rounded bg-red-600 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-red-700 disabled:opacity-40"
                              >
                                {rowBusy ? 'Rejecting…' : 'Confirm Rejection'}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setRejectingId(null);
                                  setRejectReason('');
                                }}
                                className="rounded border border-[#E4E7ED] bg-white px-3 py-1.5 text-[11px] text-[#566378] hover:bg-[#FBFBFA] hover:text-[#0b132b]"
                              >
                                Cancel
                              </button>
                            </form>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="No Pending Asset Candidates"
            description="All asset candidates have been reviewed."
          />
        )}
      </div>

      {/* Duplicate Candidates */}
      <div>
        <h2 className="mb-4 font-medium text-[11px] uppercase tracking-widest text-[#9A9A95]">
          Duplicate Candidates
        </h2>
        {duplicates.length > 0 ? (
          <div className="overflow-x-auto rounded-lg border border-[#E4E7ED] bg-white shadow-sm">
            <table className="w-full border-collapse text-left text-[12.5px]">
              <thead>
                <tr className="border-b border-[#E4E7ED] font-medium text-[10.5px] uppercase tracking-wider text-[#9A9A95]">
                  <th className={TH}>Confidence</th>
                  <th className={TH}>Match Reasons</th>
                  <th className={TH}>Status</th>
                  <th className={TH}>Created</th>
                  <th className={TH}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7ED]">
                {duplicates.map((d) => {
                  const rowBusy = busyId === d.id;
                  return (
                    <tr key={d.id} className="text-[#566378] hover:bg-[#FBFBFA]">
                      <td className="px-5 py-4 font-normal text-[11px]">
                        {Math.round(d.confidence_score * 100)}%
                      </td>
                      <td className="px-5 py-4 text-[11.5px]">
                        {Array.isArray(d.match_reasons_json)
                          ? d.match_reasons_json.join(', ')
                          : String(d.match_reasons_json || '—')}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`${BADGE_BASE} ${
                            STATUS_COLOURS[d.status] ?? 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          {d.status}
                        </span>
                      </td>
                      <td className="px-5 py-4 font-normal text-[11px] text-[#9A9A95]">
                        {new Date(d.created_at).toLocaleDateString('en-GB')}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          {rowBusy && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#9A9A95]" />}
                          <button
                            type="button"
                            onClick={() => handleResolve(d, 'MERGED')}
                            disabled={busy}
                            className="text-[11px] font-medium text-amber-700 hover:text-amber-800 hover:underline disabled:opacity-40 disabled:no-underline"
                          >
                            Merge
                          </button>
                          <button
                            type="button"
                            onClick={() => handleResolve(d, 'DISMISSED_SEPARATE')}
                            disabled={busy}
                            className="text-[11px] font-medium text-[#566378] hover:text-[#0b132b] hover:underline disabled:opacity-40 disabled:no-underline"
                          >
                            Keep Separate
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="No Duplicate Candidates Pending"
            description="No duplicate asset pairs require resolution."
          />
        )}
      </div>
    </div>
  );
}
