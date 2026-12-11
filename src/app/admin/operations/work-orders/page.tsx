import React from 'react';
import { listWorkOrders } from '@/server/work';
import { listSites } from '@/server/estate';
import { WorkOrdersPageClient } from './WorkOrdersPageClient';
import { getCurrentSession } from '@/server/identity';

export const dynamic = 'force-dynamic';

export default async function WorkOrdersPage() {
  // Scopes every tenant-aware query below to the signed-in operator.
  const session = await getCurrentSession();
  const [workOrders, sites] = await Promise.all([
    listWorkOrders({ scope: session, limit: 200 }),
    listSites({ scope: session }),
  ]);

  return <WorkOrdersPageClient initialWorkOrders={workOrders} sites={sites} />;
}
