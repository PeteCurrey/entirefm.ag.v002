import React from 'react';
import { listSites } from '@/server/estate';
import { listWorkOrders } from '@/server/work';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { WorkOrdersMapCard } from '@/components/admin/WorkOrdersMapCard';
import { getCurrentSession } from '@/server/identity';

export const dynamic = 'force-dynamic';

export default async function OperationsMapPage() {
  // Scopes every tenant-aware query below to the signed-in operator.
  const session = await getCurrentSession();
  const [sites, activeJobs] = await Promise.all([
    listSites({ scope: session, status: 'ACTIVE' }),
    listWorkOrders({ scope: session, limit: 100 }),
  ]);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        category="Operations"
        title="Operations Radar Map"
        description="Geospatial distribution of managed client sites, active emergency callouts, and field contractor coverage points."
      />

      <WorkOrdersMapCard
        workOrders={activeJobs}
        sites={sites}
        statusFilter="ALL"
      />
    </div>
  );
}
