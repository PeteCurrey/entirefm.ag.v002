import { getCurrentSession } from '@/server/identity';
import { dbQuery } from '@/server/db/client';
import { redirect } from 'next/navigation';
import EmptyState from '@/components/admin/EmptyState';
import { CheckCircle2, XCircle, FileText, Clock, User, Building } from 'lucide-react';
import { CompletionReviewActions } from './CompletionReviewActions';

export const dynamic = 'force-dynamic';

export default async function AdminCompletionReviewPage() {
  const session = await getCurrentSession();
  if (!session) redirect('/login');

  const { data: reports } = await dbQuery<any[]>(
    `service_reports?status=eq.SUBMITTED&order=submitted_at.desc&limit=50&select=*,site:sites(name,town),work_order:work_orders(reference,priority)`
  );

  const pendingReports = reports || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extralight text-[#0b132b] tracking-tight">Service Completion Review Desk</h1>
        <p className="text-[#0b132b] text-sm mt-1">
          Review field service reports, verify evidence, check signatory declarations, and authorise operational closure.
        </p>
      </div>

      {pendingReports.length === 0 ? (
        <EmptyState
          title="No Completions Awaiting Review"
          description="Submitted field reports from engineers and contractors will appear here for operational sign-off."
          icon="CheckCircle"
        />
      ) : (
        <div className="space-y-4">
          {pendingReports.map(r => (
            <div
              key={r.id}
              className="bg-white border border-[#E4E7ED] rounded-xl p-5 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E4E7ED] pb-3">
                <div className="flex items-center gap-3">
                  <span className="text-base font-light text-[#0b132b]">{r.report_number}</span>
                  <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 text-xs px-2.5 py-0.5 rounded font-light">
                    AWAITING REVIEW
                  </span>
                  {r.work_order?.reference && (
                    <span className="text-xs text-[#0b132b] font-normal">
                      WO: {r.work_order.reference}
                    </span>
                  )}
                </div>
                <div className="text-xs text-[#0b132b] flex items-center gap-1 font-normal">
                  <Clock className="w-3.5 h-3.5" />
                  {r.submitted_at ? new Date(r.submitted_at).toLocaleString('en-GB') : 'Recently'}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-xs text-[#0b132b] block">Location</span>
                  <span className="text-[#0b132b] font-normal flex items-center gap-1 mt-0.5">
                    <Building className="w-3.5 h-3.5 text-[#0b132b]" />
                    {r.site?.name || 'Site'} {r.site?.town ? `(${r.site.town})` : ''}
                  </span>
                </div>

                {r.signatory_name && (
                  <div>
                    <span className="text-xs text-[#0b132b] block">Site Signatory</span>
                    <span className="text-[#0b132b] font-normal flex items-center gap-1 mt-0.5">
                      <User className="w-3.5 h-3.5 text-[#0b132b]" />
                      {r.signatory_name} {r.signatory_organisation ? `(${r.signatory_organisation})` : ''}
                    </span>
                  </div>
                )}
              </div>

              {r.ai_draft_narrative && (
                <div className="bg-[#FBFBFA] rounded-lg p-3 border border-[#E4E7ED]">
                  <span className="text-xs text-[#0b132b] uppercase tracking-wider font-light block mb-1">
                    Field Summary
                  </span>
                  <p className="text-xs text-[#0b132b]/90 leading-relaxed font-normal">
                    {r.ai_draft_narrative}
                  </p>
                </div>
              )}

              <CompletionReviewActions reportId={r.id} reportNumber={r.report_number} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
