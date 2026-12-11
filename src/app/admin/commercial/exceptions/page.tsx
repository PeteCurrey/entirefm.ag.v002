import React from 'react';
import Link from 'next/link';
import { dbQuery } from '@/server/db/client';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { EmptyState } from '@/components/admin/EmptyState';
import { ResolveExceptionAction } from './ResolveExceptionAction';

export const dynamic = 'force-dynamic';

export default async function CommercialExceptionsPage() {
  const { data: exceptions } = await dbQuery<any[]>(
    'commercial_exceptions?is_resolved=eq.false&select=*&order=created_at.desc'
  );

  return (
    <div className="space-y-8">
      <AdminPageHeader
        category="Commercial"
        title="Commercial Exceptions Desk"
        description="Active margin warnings, missing labour rates, stale supplier prices, unbilled work, and cost variance alerts."
        action={
          <div className="flex items-center gap-3">
            <Link
              href="/admin/commercial/quotes"
              className="rounded bg-white px-3 py-1.5 text-[12px] font-normal text-[#566378] border border-[#E4E7ED] hover:text-[#0b132b]"
            >
              Quotes Desk →
            </Link>
          </div>
        }
      />

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-medium text-[12px] uppercase tracking-wider text-[#566378]">
            Exceptions Queue ({exceptions?.length || 0})
          </h3>
        </div>

        {exceptions && exceptions.length > 0 ? (
          <div className="space-y-3">
            {exceptions.map((e) => (
              <div
                key={e.id}
                className="flex items-start justify-between gap-4 rounded-lg border border-[#E4E7ED] bg-white shadow-sm p-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-normal ${
                        e.severity === 'BLOCKING'
                          ? 'bg-rose-50 text-rose-700 border border-rose-200'
                          : e.severity === 'WARNING'
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-blue-50 text-blue-700 border border-blue-200'
                      }`}
                    >
                      {e.severity}
                    </span>
                    <span className="font-normal text-[11px] text-[#566378]">
                      {e.object_type} · Ref: {e.object_id.slice(0, 8)}
                    </span>
                  </div>
                  <p className="text-[13px] text-[#0b132b] font-normal">{e.detail}</p>
                </div>

                <div className="flex shrink-0 items-start gap-3">
                  <span className="mt-1 font-normal text-[11px] text-[#9A9A95]">
                    {new Date(e.created_at).toLocaleDateString('en-GB')}
                  </span>
                  <ResolveExceptionAction exceptionId={e.id} detail={e.detail} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No Active Commercial Exceptions"
            description="All quotes, labour rates, and cost commitments comply with standard commercial policy."
            actionText="View Commercial WIP"
            actionHref="/admin/commercial/wip"
          />
        )}
      </div>
    </div>
  );
}
