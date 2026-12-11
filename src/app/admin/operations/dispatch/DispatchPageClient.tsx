'use client';

/**
 * DISPATCH & RESOURCE MATCHING — INTERACTIVE DISPATCH
 * ==================================================
 * "Match & Dispatch Contractor" opens a candidate drawer for the work order and
 * posts the chosen provider to the canonical assignment endpoint:
 *
 *   POST /api/admin/work-orders/[id]/assign
 *        { type: 'CONTRACTOR', contractor_org_id }
 *
 * Candidates come from evaluateCandidateProvider (server-side, in page.tsx), which
 * separates legal/operational ELIGIBILITY from preferential RANKING. Ineligible
 * providers are shown with their blocking reasons but cannot be dispatched — the
 * decision stays auditable and the operator sees why a contractor is unavailable
 * rather than a silently shortened list.
 */

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, CheckCircle2, Loader2, X } from 'lucide-react';
import { SLAPill } from '@/components/admin/SLAPill';

export interface DispatchCandidate {
  providerOrgId: string;
  name: string;
  primaryTrade: string | null;
  vettingStatus: string;
  performanceScore: number;
  isEligible: boolean;
  reasons: string[];
  rankingScore: number;
}

export interface DispatchJob {
  id: string;
  workOrderNumber: string;
  title: string;
  priority: string;
  workType: string;
  siteName: string | null;
  sitePostcode: string | null;
  slaResolutionDueAt: string | null;
  candidates: DispatchCandidate[];
}

type Feedback = { kind: 'error' | 'success'; message: string } | null;

export function DispatchPageClient({
  jobs,
  providerCount,
}: {
  jobs: DispatchJob[];
  providerCount: number;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [openJobId, setOpenJobId] = useState<string | null>(null);
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);

  const openJob = jobs.find((j) => j.id === openJobId) || null;
  const busy = submittingId !== null || isPending;

  async function dispatchTo(job: DispatchJob, candidate: DispatchCandidate) {
    if (
      !window.confirm(
        `Dispatch ${job.workOrderNumber} to ${candidate.name}? This assigns the work order and notifies the contractor.`
      )
    ) {
      return;
    }

    setSubmittingId(candidate.providerOrgId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/work-orders/${job.id}/assign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'CONTRACTOR', contractor_org_id: candidate.providerOrgId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Dispatch failed (${res.status})`);

      setFeedback({
        kind: 'success',
        message: `${job.workOrderNumber} dispatched to ${candidate.name}.`,
      });
      setOpenJobId(null);
      startTransition(() => router.refresh());
    } catch (err: any) {
      setFeedback({ kind: 'error', message: err?.message || 'Dispatch failed' });
    } finally {
      setSubmittingId(null);
    }
  }

  return (
    <>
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Unassigned Work Queue */}
        <div className="rounded-lg border border-[#E4E7ED] bg-white shadow-sm p-5 lg:col-span-2">
          <div className="flex items-center justify-between border-b border-[#E4E7ED] pb-3">
            <h2 className="text-[12px] font-normal uppercase tracking-wider text-[#0b132b]">
              Unassigned Work Orders ({jobs.length})
            </h2>
            <span className="font-normal text-[11px] text-[#9A9A95]">Human-Operated Dispatch</span>
          </div>

          <div className="mt-4 space-y-3">
            {jobs.length > 0 ? (
              jobs.map((job) => {
                const eligibleCount = job.candidates.filter((c) => c.isEligible).length;
                return (
                  <div
                    key={job.id}
                    className="rounded-lg border border-[#E4E7ED] bg-[#FBFBFA] p-4 transition hover:border-brand-electric/50"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-normal text-[11px] text-[#9A9A95]">
                            {job.workOrderNumber}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 font-normal text-[9px] ${
                              job.priority === 'P1_CRITICAL'
                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                : 'bg-[#F7F7F6] text-[#566378] border border-[#E4E7ED]'
                            }`}
                          >
                            {job.priority}
                          </span>
                        </div>
                        <h3 className="mt-1 font-light text-[#0b132b]">{job.title}</h3>
                        <p className="text-[12px] text-[#566378]">
                          {job.siteName} {job.sitePostcode ? `· ${job.sitePostcode}` : ''}
                        </p>
                      </div>

                      <SLAPill resolutionDueAt={job.slaResolutionDueAt ?? undefined} />
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-[#E4E7ED] pt-3">
                      <span className="font-normal text-[11px] text-[#9A9A95]">
                        Type: {job.workType} ·{' '}
                        {eligibleCount > 0 ? (
                          <span className="text-emerald-700">{eligibleCount} eligible contractor(s)</span>
                        ) : (
                          <span className="text-amber-700">no eligible contractor</span>
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setFeedback(null);
                          setOpenJobId(job.id);
                        }}
                        disabled={busy}
                        className="rounded bg-brand-electric px-3 py-1 text-[11.5px] font-normal text-white hover:bg-brand-indigo disabled:opacity-40"
                      >
                        Match &amp; Dispatch Contractor
                      </button>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="rounded border border-dashed border-[#E4E7ED] p-8 text-center text-[12.5px] text-[#9A9A95]">
                All issued work orders are currently dispatched.
              </div>
            )}
          </div>
        </div>

        {/* Supply Chain Network summary */}
        <div className="rounded-lg border border-[#E4E7ED] bg-white shadow-sm p-5">
          <div className="flex items-center justify-between border-b border-[#E4E7ED] pb-3">
            <h2 className="text-[12px] font-normal uppercase tracking-wider text-[#0b132b]">
              Supply Chain Network ({providerCount})
            </h2>
          </div>
          <p className="mt-4 text-[12px] leading-relaxed text-[#566378]">
            Contractors are matched per work order against trade, vetting, insurance and client
            restrictions. Open <span className="text-[#0b132b]">Match &amp; Dispatch</span> on a job to
            see ranked candidates and the reasons behind each decision.
          </p>
        </div>
      </div>

      {/* Candidate drawer */}
      {openJob && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Dispatch candidates for ${openJob.workOrderNumber}`}
        >
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#E4E7ED] bg-white shadow-lg">
            <div className="flex items-start justify-between border-b border-[#E4E7ED] p-5">
              <div>
                <h3 className="text-[14px] font-normal text-[#0b132b]">
                  Dispatch {openJob.workOrderNumber}
                </h3>
                <p className="mt-0.5 text-[12px] text-[#566378]">
                  {openJob.title} · {openJob.workType}
                  {openJob.siteName ? ` · ${openJob.siteName}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpenJobId(null)}
                aria-label="Close dispatch candidates"
                className="rounded p-1 text-[#9A9A95] hover:bg-[#FBFBFA] hover:text-[#0b132b]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="border-b border-[#E4E7ED] bg-[#FBFBFA] px-5 py-2.5 text-[11px] text-[#566378]">
              Checks applied: vetting, insurance, accreditations and client restrictions. Trade
              suitability is not auto-checked — confirm the contractor covers{' '}
              <span className="text-[#0b132b]">{openJob.workType}</span> work before dispatching.
            </p>

            <div className="divide-y divide-[#E4E7ED]">
              {openJob.candidates.length === 0 && (
                <p className="p-5 text-[12.5px] text-[#9A9A95]">
                  No contractors are registered in the supply chain directory.
                </p>
              )}

              {openJob.candidates.map((c) => (
                <div key={c.providerOrgId} className="flex items-start justify-between gap-4 p-5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-light text-[#0b132b]">{c.name}</span>
                      {c.isEligible ? (
                        <span className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[9px] text-emerald-700">
                          ELIGIBLE · RANK {c.rankingScore}
                        </span>
                      ) : (
                        <span className="rounded border border-red-200 bg-red-50 px-1.5 py-0.5 text-[9px] text-red-700">
                          NOT ELIGIBLE
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-[11.5px] text-[#9A9A95]">
                      Trade: {c.primaryTrade || 'General FM'} · Score: {c.performanceScore}/100 ·{' '}
                      {c.vettingStatus}
                    </div>
                    <ul className="mt-2 space-y-0.5">
                      {c.reasons.map((reason, i) => (
                        <li
                          key={i}
                          className={`text-[11px] ${
                            reason.startsWith('✕') ? 'text-red-700' : 'text-[#566378]'
                          }`}
                        >
                          {reason}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => dispatchTo(openJob, c)}
                    disabled={!c.isEligible || busy}
                    title={c.isEligible ? undefined : 'Blocked by the eligibility checks listed'}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded bg-brand-electric px-3 py-1.5 text-[11.5px] font-normal text-white hover:bg-brand-indigo disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {submittingId === c.providerOrgId && (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    )}
                    Dispatch
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
