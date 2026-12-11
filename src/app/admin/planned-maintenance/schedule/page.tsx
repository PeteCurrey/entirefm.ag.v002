import React from 'react';
import { listOccurrences } from '@/server/ppm';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { EmptyState } from '@/components/admin/EmptyState';

export const dynamic = 'force-dynamic';

const OCC_STATUS_COLOURS: Record<string, string> = {
  PLANNED: 'bg-blue-900/40 text-blue-300',
  GENERATED: 'bg-brand-carbon/40 text-brand-electric-bright',
  SATISFIED: 'bg-emerald-900/40 text-emerald-300',
  MISSED: 'bg-red-900/40 text-red-300',
  NO_ACCESS: 'bg-orange-900/40 text-orange-300',
  CANCELLED: 'bg-[#F7F7F6] text-[#9A9A95]',
};

export default async function PPMSchedulePage() {
  const occurrences = await listOccurrences().catch(() => []);

  return (
    <div className="space-y-8">
      <AdminPageHeader
        category="Planned Maintenance"
        title="PPM Schedule"
        description="Planned maintenance occurrences and execution windows across all active plans."
      />

      {occurrences.length > 0 ? (
        <div className="overflow-x-auto rounded-lg border border-[#E4E7ED] bg-white shadow-sm">
          <table className="w-full min-w-[64rem] border-collapse text-left text-[12.5px]">
            <thead>
              <tr className="border-b border-[#E4E7ED] font-medium text-[10.5px] uppercase tracking-wider text-[#9A9A95]">
                <th className="px-5 py-3">Occurrence Code</th>
                <th className="px-5 py-3">Planned Date</th>
                <th className="px-5 py-3">Execution Window</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Work Order</th>
                <th className="px-5 py-3">Satisfied At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7ED]">
              {occurrences.map((o) => (
                <tr key={o.id} className="text-[#566378] hover:bg-[#FBFBFA]">
                  <td className="px-5 py-4 font-normal text-[11px] text-white">{o.occurrence_code}</td>
                  <td className="px-5 py-4 font-normal text-[11px] text-white">
                    {new Date(o.planned_date).toLocaleDateString('en-GB')}
                  </td>
                  <td className="px-5 py-4 font-normal text-[11px] text-[#566378]">
                    {new Date(o.window_start_date).toLocaleDateString('en-GB')} → {new Date(o.window_end_date).toLocaleDateString('en-GB')}
                  </td>
                  <td className="px-5 py-4">
                    <span className={`rounded px-2 py-0.5 font-normal text-[10px]${OCC_STATUS_COLOURS[o.status] ?? 'bg-[#F7F7F6] text-[#566378]'}`}>
                      {o.status}
                    </span>
                  </td>
                  <td className="px-5 py-4 font-normal text-[11px] text-[#566378]">
                    {o.work_order_id ? (
                      <span className="text-brand-electric-bright">WO Linked ({o.work_order_id})</span>
                    ) : (
                      <span className="text-[#9A9A95]">—</span>
                    )}
                  </td>
                  <td className="px-5 py-4 font-normal text-[11px] text-[#9A9A95]">
                    {o.satisfied_at ? new Date(o.satisfied_at).toLocaleDateString('en-GB') : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          title="No Scheduled Occurrences"
          description="Generate occurrences from an active maintenance plan to populate the schedule."
        />
      )}
    </div>
  );
}
