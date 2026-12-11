import React from 'react';
import type { Metadata } from 'next';
import { getCurrentSession } from '@/server/identity';
import { redirect, notFound } from 'next/navigation';
import { dbQuery } from '@/server/db/client';
import { assembleJobPack } from '@/server/contractor/job-pack-engine';
import { JobPackPanel } from '@/components/contractor/JobPackPanel';
import Link from 'next/link';
import {
  ArrowLeft,
  Building2,
  Calendar,
  Clock,
  MapPin,
  Shield,
  User,
  Wrench,
  AlertTriangle,
} from 'lucide-react';

export const metadata: Metadata = {
  title: { absolute: 'Work Order Details | TAFM Contractor Platform' },
  description: 'Work order dispatch details, site access, and pre-attendance Job Pack.',
};

export const dynamic = 'force-dynamic';

export default async function ContractorWorkOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getCurrentSession();
  if (!session) redirect('/login?redirect=/contractor/work');

  const { id } = await params;

  // 1. Query work order
  const { data: woData } = await dbQuery<any[]>(
    `work_orders?id=eq.${encodeURIComponent(id)}&select=*,site:sites(*),client_account:client_accounts(*)`
  );

  let workOrder = woData && woData.length > 0 ? woData[0] : null;

  // If not found by work_orders.id, try matching work_assignments.id
  if (!workOrder) {
    const { data: assignData } = await dbQuery<any[]>(
      `work_assignments?id=eq.${encodeURIComponent(id)}&select=*,work_order:work_orders(*,site:sites(*),client_account:client_accounts(*))`
    );
    if (assignData && assignData.length > 0) {
      workOrder = assignData[0].work_order;
    }
  }

  if (!workOrder) {
    notFound();
  }

  // 2. Assemble Job Pack
  let jobPack = null;
  try {
    jobPack = await assembleJobPack(workOrder.id, session);
  } catch (err) {
    console.error('Job Pack assembly error:', err);
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div>
        <Link
          href="/contractor/work"
          className="text-xs text-[#566378] hover:text-white flex items-center gap-1.5 font-normal mb-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Work Orders
        </Link>
      </div>

      {/* Header */}
      <div className="rounded-2xl border border-[#E4E7ED] bg-gradient-to-r from-brand-carbon via-brand-carbon/90 to-brand-void p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 shadow-xl">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10.5px] uppercase tracking-widest text-brand-electric-bright font-bold">
              {workOrder.work_order_number || 'WORK ORDER'}
            </span>
            <span className="px-2 py-0.5 rounded bg-[#FBFBFA] text-[#0b132b] border border-[#E4E7ED] text-[10px] font-normal">
              {workOrder.status || 'ACCEPTED'}
            </span>
            <span className="px-2 py-0.5 rounded bg-[#FBFBFA] text-[#0b132b] border border-[#E4E7ED] text-[10px] font-normal">
              {workOrder.priority || 'P3_ROUTINE'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-light text-[#0b132b] tracking-tight">{workOrder.title}</h1>
          <p className="text-xs text-[#566378] font-normal">
            {workOrder.site?.name} &bull; {workOrder.client_account?.name} &bull; {workOrder.trade}
          </p>
        </div>
      </div>

      {/* Embedded CP-06 Job Pack Readiness Panel */}
      <JobPackPanel
        workOrderId={workOrder.id}
        initialJobPack={jobPack}
      />

      {/* Work Order Details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-xl border border-[#E4E7ED] bg-white shadow-sm p-6 space-y-4">
          <h3 className="text-sm font-medium text-[#0b132b] border-b border-[#E4E7ED] pb-3 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-brand-electric" />
            Location &amp; Access Details
          </h3>
          <div className="space-y-2 text-xs font-normal">
            <div>
              <span className="text-[#9A9A95] block">Site Name</span>
              <span className="text-[#0b132b] block mt-0.5">{workOrder.site?.name || 'Site Location'}</span>
              <span className="text-[#566378] text-[11px] block">{workOrder.site?.address_line1}, {workOrder.site?.city}</span>
            </div>
            <div>
              <span className="text-[#9A9A95] block">Site Opening / Access Window</span>
              <span className="text-[#0b132b] block mt-0.5">{workOrder.site?.access_hours || '08:00 - 18:00'}</span>
            </div>
            <div>
              <span className="text-[#9A9A95] block">Site Security &amp; Contact</span>
              <span className="text-[#0b132b] block mt-0.5">{workOrder.site?.contact_name || 'Building Reception'} ({workOrder.site?.contact_phone || 'On Site'})</span>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#E4E7ED] bg-white shadow-sm p-6 space-y-4">
          <h3 className="text-sm font-medium text-[#0b132b] border-b border-[#E4E7ED] pb-3 flex items-center gap-2">
            <Wrench className="w-4 h-4 text-brand-electric" />
            Scope of Works
          </h3>
          <p className="text-xs text-[#566378] font-light leading-relaxed">
            {workOrder.description || 'Deliver scheduled maintenance per asset specifications.'}
          </p>
        </div>
      </div>
    </div>
  );
}
