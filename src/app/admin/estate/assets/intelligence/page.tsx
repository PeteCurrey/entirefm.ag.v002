import React from 'react';
import { getCurrentSession } from '@/server/identity';
import { getAssetIntelligenceSummary } from '@/server/asset-intelligence';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { EmptyState } from '@/components/admin/EmptyState';

export const dynamic = 'force-dynamic';

export default async function AssetIntelligencePage() {
  const session = await getCurrentSession();
  const summary = await getAssetIntelligenceSummary(session || ({} as any));

  return (
    <div className="space-y-8">
      <AdminPageHeader
        category="Estate & Assets"
        title="Asset Intelligence & Lifecycle"
        description="Deterministic lifecycle cost tracking, condition evidence, repeat failure detection, and predictive maintenance readiness."
        action={
          <div className="flex items-center gap-3">
            <a
              href="/admin/estate/assets/replacement-reviews"
              className="rounded border border-[#E4E7ED] bg-white px-3.5 py-1.5 text-[12.5px] font-normal text-[#566378] hover:bg-[#FBFBFA] hover:text-[#0b132b]"
            >
              Replacement Reviews
            </a>
            <a
              href="/admin/estate/assets"
              className="rounded bg-brand-electric px-3.5 py-1.5 text-[12.5px] font-normal text-white shadow hover:bg-brand-indigo"
            >
              Asset Register
            </a>
          </div>
        }
      />

      {/* KPI Overview Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-lg border border-[#E4E7ED] bg-white shadow-sm p-4">
          <div className="font-medium text-[10.5px] uppercase tracking-wider text-[#9A9A95]">Active Assets</div>
          <div className="mt-1 text-2xl font-light text-[#0b132b]">{summary.total_assets}</div>
          <div className="mt-1 text-[11px] text-[#566378]">Registered in estate</div>
        </div>

        <div className="rounded-lg border border-[#E4E7ED] bg-white shadow-sm p-4">
          <div className="font-medium text-[10.5px] uppercase tracking-wider text-[#9A9A95]">Assets With Signals</div>
          <div className="mt-1 text-2xl font-light text-amber-400">{summary.assets_with_signals}</div>
          <div className="mt-1 text-[11px] text-[#566378]">{summary.critical_signals} critical severity</div>
        </div>

        <div className="rounded-lg border border-[#E4E7ED] bg-white shadow-sm p-4">
          <div className="font-medium text-[10.5px] uppercase tracking-wider text-[#9A9A95]">Repeat Failures (90d)</div>
          <div className="mt-1 text-2xl font-light text-rose-400">{summary.repeat_failure_assets.length}</div>
          <div className="mt-1 text-[11px] text-[#566378]">≥3 same-category failures</div>
        </div>

        <div className="rounded-lg border border-[#E4E7ED] bg-white shadow-sm p-4">
          <div className="font-medium text-[10.5px] uppercase tracking-wider text-[#9A9A95]">Replacement Candidates</div>
          <div className="mt-1 text-2xl font-light text-brand-electric">{summary.replacement_candidates.length}</div>
          <div className="mt-1 text-[11px] text-[#566378]">Multi-signal review recommended</div>
        </div>
      </div>

      {summary.data_status === 'NO_DATA' ? (
        <EmptyState
          title="No Asset Intelligence Data Available"
          description="Import an asset register or register assets to begin deterministic lifecycle cost, condition tracking, and repeat failure analysis."
          action={{
            label: "Open Migration Centre",
            href: "/admin/platform/imports"
          }}
        />
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          {/* Repeat Failures Section */}
          <div className="rounded-lg border border-[#E4E7ED] bg-white shadow-sm p-5">
            <h3 className="text-sm font-normal text-[#0b132b]">Repeat Failure Assets (90 Days)</h3>
            <p className="mt-0.5 text-[11.5px] text-[#566378]">Assets with 3+ failures in the same category within window</p>

            {summary.repeat_failure_assets.length === 0 ? (
              <div className="mt-4 text-[12px] text-[#9A9A95]">No repeat failure patterns detected in the last 90 days.</div>
            ) : (
              <div className="mt-4 space-y-3">
                {summary.repeat_failure_assets.map((rf) => (
                  <div key={rf.asset_id} className="flex items-center justify-between rounded border border-[#E4E7ED] bg-[#FBFBFA] p-3">
                    <div>
                      <div className="text-[11.5px] font-normal text-[#0b132b]">{rf.asset_reference} — {rf.asset_name}</div>
                      <div className="text-[11px] text-[#566378]">{rf.site_name} · {rf.failure_categories.join(', ')}</div>
                    </div>
                    <span className="rounded bg-rose-500/20 px-2 py-0.5 text-[11px] font-normal text-rose-300">
                      {rf.failure_count} failures
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Data Quality Completeness */}
          <div className="rounded-lg border border-[#E4E7ED] bg-white shadow-sm p-5">
            <h3 className="text-sm font-normal text-[#0b132b]">Asset Register Completeness</h3>
            <p className="mt-0.5 text-[11.5px] text-[#566378]">Deterministic data quality coverage across registered assets</p>

            <div className="mt-4 space-y-3">
              <div>
                <div className="flex justify-between text-[11.5px]">
                  <span className="text-[#566378]">Install Date Coverage</span>
                  <span className="font-normal text-[#0b132b]">{summary.data_quality.install_date_coverage_pct}%</span>
                </div>
                <div className="mt-1 h-1.5 w-full rounded-full bg-[#FBFBFA]">
                  <div className="h-1.5 rounded-full bg-brand-electric" style={{ width: `${summary.data_quality.install_date_coverage_pct}%` }} />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[11.5px]">
                  <span className="text-[#566378]">Manufacturer / Model Coverage</span>
                  <span className="font-normal text-[#0b132b]">{summary.data_quality.manufacturer_coverage_pct}%</span>
                </div>
                <div className="mt-1 h-1.5 w-full rounded-full bg-[#FBFBFA]">
                  <div className="h-1.5 rounded-full bg-brand-electric" style={{ width: `${summary.data_quality.manufacturer_coverage_pct}%` }} />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[11.5px]">
                  <span className="text-[#566378]">Condition Assessed Coverage</span>
                  <span className="font-normal text-[#0b132b]">{summary.data_quality.condition_assessed_pct}%</span>
                </div>
                <div className="mt-1 h-1.5 w-full rounded-full bg-[#FBFBFA]">
                  <div className="h-1.5 rounded-full bg-amber-400" style={{ width: `${summary.data_quality.condition_assessed_pct}%` }} />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[11.5px]">
                  <span className="text-[#566378]">Expected Life Configured</span>
                  <span className="font-normal text-[#0b132b]">{summary.data_quality.expected_life_coverage_pct}%</span>
                </div>
                <div className="mt-1 h-1.5 w-full rounded-full bg-[#FBFBFA]">
                  <div className="h-1.5 rounded-full bg-brand-indigo" style={{ width: `${summary.data_quality.expected_life_coverage_pct}%` }} />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
