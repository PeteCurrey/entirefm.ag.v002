import React from 'react';
import { notFound } from 'next/navigation';
import { listSites, listAssets, listBuildings, listSpaces, listClientAccounts, Site } from '@/server/estate';
import { listWorkOrders } from '@/server/work';
import { listComplianceObligations } from '@/server/compliance';
import { Site360Client } from '@/components/admin/site-360/Site360Client';
import { getCurrentSession } from '@/server/identity';

export const dynamic = 'force-dynamic';

interface Site360PageProps {
  params: Promise<{ id: string }>;
}

export default async function Site360Page({ params }: Site360PageProps) {
  // Scopes every tenant-aware query below to the signed-in operator.
  const session = await getCurrentSession();
  const { id } = await params;
  const allSites = await listSites({ scope: session });

  const currentSite = allSites.find((s) => s.id === id || s.site_code === id);

  if (!currentSite) {
    notFound();
  }

  const [assets, buildings, spaces, workOrders, compliance, clientAccounts] = await Promise.all([
    listAssets({ scope: session, siteId: currentSite.id }),
    listBuildings(currentSite.id),
    listSpaces(currentSite.id),
    listWorkOrders({ scope: session, siteId: currentSite.id }),
    listComplianceObligations({ siteId: currentSite.id }),
    listClientAccounts().catch(() => []),
  ]);

  return (
    <Site360Client
      currentSite={currentSite}
      allSites={allSites}
      clientAccounts={clientAccounts}
      assets={assets}
      buildings={buildings}
      spaces={spaces}
      workOrders={workOrders}
      complianceObligations={compliance}
    />
  );
}

