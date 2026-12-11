import React from 'react';
import Link from 'next/link';
import { listComplianceObligations } from '@/server/compliance';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { EmptyState } from '@/components/admin/EmptyState';

export const dynamic = 'force-dynamic';

export default async function ComplianceObligationsPage() {
  const obligations = await listComplianceObligations();

  return (
    <div className="space-y-8">
      <AdminPageHeader
        category="Compliance"
        title="Statutory Obligations & Duty Register"
        description="Versioned legal standards, recurring inspection duties, water hygiene, fire alarm, gas safety, and electrical testing schedules."
        action={
          <Link
            href="/admin/compliance"
            className="rounded border border-[#E4E7ED] bg-white px-3.5 py-1.5 text-[12.5px] font-normal text-[#0b132b] hover:bg-[#FBFBFA]"
          >
            ← Command Centre
          </Link>
        }
      />

      {obligations.length > 0 ? (
        <div className="overflow-x-auto rounded-lg border border-[#E4E7ED] bg-white shadow-sm">
          <table className="w-full min-w-[64rem] border-collapse text-left text-[12.5px]">
            <thead>
              <tr className="border-b border-[#E4E7ED] font-medium text-[10.5px] uppercase tracking-wider text-[#9A9A95]">
                <th className="px-5 py-3">Site / Scope</th>
                <th className="px-5 py-3">Statutory Rule / Version</th>
                <th className="px-5 py-3">Responsible Party</th>
                <th className="px-5 py-3">Frequency</th>
                <th className="px-5 py-3">Next Due</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7ED]">
              {obligations.map((ob) => (
                <tr key={ob.id} className="text-[#566378] hover:bg-[#FBFBFA]">
                  <td className="px-5 py-4">
                    <div className="font-light text-[#0b132b]">{ob.site?.name || 'Site'}</div>
                    <div className="text-[11.5px] text-[#9A9A95]">
                      Asset: {ob.asset?.name || 'System / Building wide duty'}
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <div className="font-normal text-[#0b132b]">{ob.rule_version?.rule?.title || 'Statutory Standard'}</div>
                    <div className="font-normal text-[11px] text-[#9A9A95]">
                      {ob.rule_version?.rule?.code || 'RULE-001'} (v{ob.rule_version?.version_number || '1'})
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <span className="font-normal text-[11.5px] text-brand-electric">
                      {ob.responsible_party || 'ENTIREFM'}
                    </span>
                    <div className="text-[10.5px] text-[#9A9A95]">
                      {ob.entirefm_contracted ? 'TAFM Contracted' : 'Client Retained'}
                    </div>
                  </td>
                  <td className="px-5 py-4 font-normal text-[11px]">
                    Every {ob.frequency_days} days
                  </td>
                  <td className="px-5 py-4 font-normal text-[11px] text-white">
                    {ob.next_due_at}
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`rounded px-2 py-0.5 font-normal text-[10px] ${
                        ob.status === 'COMPLIANT'
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : ob.status === 'OVERDUE'
                          ? 'bg-rose-500/20 text-rose-300'
                          : 'bg-amber-500/20 text-amber-300'
                      }`}
                    >
                      {ob.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          title="No Compliance Obligations Configured"
          description="Statutory duties and recurring inspection schedules are established via applicability assessments."
          actionText="Run Applicability Assessment"
          actionHref="/admin/compliance/applicability"
        />
      )}
    </div>
  );
}
