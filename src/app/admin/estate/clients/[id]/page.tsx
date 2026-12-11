import React from 'react';
import { notFound } from 'next/navigation';
import { getClientAccount, listContracts, listSites, listAssets } from '@/server/estate';
import { listEligibleAccountManagers } from '@/server/estate/account-managers';
import { listWorkOrders } from '@/server/work';
import { listQuotes } from '@/server/commercial';
import { listMaintenancePlans } from '@/server/ppm';
import { listClientInvoices } from '@/server/finance';
import { ClientHubClient } from './ClientHubClient';
import { getCurrentSession } from '@/server/identity';

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ id: string }>;
}

export default async function ClientDetailPage({ params }: Props) {
  // Scopes every tenant-aware query below to the signed-in operator.
  const session = await getCurrentSession();
  const { id } = await params;
  const client = await getClientAccount(id);

  if (!client) {
    notFound();
  }

  const [contracts, sites, quotes, ppmPlans, accountManagers, invoices] = await Promise.all([
    listContracts(client.id),
    listSites({ scope: session, clientAccountId: client.id }),
    listQuotes({ clientAccountId: client.id }).catch(() => []),
    listMaintenancePlans({ clientAccountId: client.id }).catch(() => []),
    listEligibleAccountManagers().catch(() => []),
    listClientInvoices({ clientAccountId: client.id }).catch(() => []),
  ]);

  const siteIds = sites.map((s) => s.id);
  const assets = (
    await Promise.all(siteIds.map((sId) => listAssets({ scope: session, siteId: sId })))
  ).flat();

  const workOrders = (
    await Promise.all(siteIds.map((sId) => listWorkOrders({ scope: session, siteId: sId })))
  ).flat();

  return (
    <ClientHubClient
      client={client}
      contracts={contracts}
      sites={sites}
      assets={assets}
      workOrders={workOrders}
      quotes={quotes}
      ppmPlans={ppmPlans}
      accountManagers={accountManagers}
      invoices={invoices}
    />
  );
}
