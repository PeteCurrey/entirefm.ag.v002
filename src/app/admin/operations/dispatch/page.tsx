import React from 'react';
import { listWorkOrders } from '@/server/work';
import { listProviders, evaluateCandidateProvider } from '@/server/supply-chain';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { DispatchPageClient, type DispatchJob } from './DispatchPageClient';
import { getCurrentSession } from '@/server/identity';

export const dynamic = 'force-dynamic';

export default async function DispatchPage() {
  // Scopes every tenant-aware query below to the signed-in operator.
  const session = await getCurrentSession();
  const [unassignedJobs, providers] = await Promise.all([
    listWorkOrders({ scope: session, status: 'ISSUED' }),
    listProviders(),
  ]);

  // Eligibility and ranking are evaluated server-side per work order so the
  // operator sees why each contractor is or isn't dispatchable.
  //
  // requiredTrade is deliberately NOT passed. evaluateCandidateProvider treats a
  // trade mismatch as a hard eligibility block, and the two sides speak different
  // vocabularies: work_orders.trade_id is a uuid FK into public.trades, while
  // provider_organisations.primary_trade is free text. Feeding the uuid in would
  // mismatch every provider and block all dispatch. Resolving trade_id to the
  // text value providers actually store needs confirming against real data
  // first — until then trade is a manual check by the dispatcher, which is how
  // this page already behaved.
  const jobs: DispatchJob[] = unassignedJobs.map((job: any) => {
    const candidates = providers
      .map((provider) => {
        const evaluation = evaluateCandidateProvider(provider, {
          clientAccountId: job.client_account_id,
          sitePostcode: job.site?.postcode,
          isEmergency: job.priority === 'P1_CRITICAL',
        });

        return {
          providerOrgId: provider.organisation_id,
          name: provider.organisation?.name || provider.organisation_id,
          primaryTrade: provider.primary_trade ?? null,
          vettingStatus: provider.vetting_status,
          performanceScore: provider.performance_score,
          isEligible: evaluation.isEligible,
          reasons: evaluation.reasons,
          rankingScore: evaluation.rankingScore,
        };
      })
      // Eligible first, then by ranking score descending.
      .sort((a, b) =>
        a.isEligible === b.isEligible
          ? b.rankingScore - a.rankingScore
          : a.isEligible
            ? -1
            : 1
      );

    return {
      id: job.id,
      workOrderNumber: job.work_order_number,
      title: job.title,
      priority: job.priority,
      workType: job.work_type,
      siteName: job.site?.name ?? null,
      sitePostcode: job.site?.postcode ?? null,
      slaResolutionDueAt: job.sla_resolution_due_at ?? null,
      candidates,
    };
  });

  return (
    <div className="space-y-8">
      <AdminPageHeader
        category="Operations"
        title="Dispatch & Resource Matching"
        description="Match unassigned work orders to certified supply-chain contractors based on trade, coverage, vetting, and performance ranking."
      />

      <DispatchPageClient jobs={jobs} providerCount={providers.length} />
    </div>
  );
}
