import React from 'react';
import { listSites, listClientAccounts } from '@/server/estate';
import { SitesPageClient } from './SitesPageClient';
import { getCurrentSession } from '@/server/identity';

export const dynamic = 'force-dynamic';

export default async function SitesPage() {
  // Scopes every tenant-aware query below to the signed-in operator.
  const session = await getCurrentSession();
  const [sites, clientAccounts] = await Promise.all([
    listSites({ scope: session }),
    listClientAccounts().catch(() => []),
  ]);

  const googleMapsApiKey =
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ||
    process.env.GOOGLE_MAPS_API_KEY ||
    '';

  return (
    <SitesPageClient
      initialSites={sites}
      clientAccounts={clientAccounts}
      googleMapsApiKey={googleMapsApiKey}
    />
  );
}
