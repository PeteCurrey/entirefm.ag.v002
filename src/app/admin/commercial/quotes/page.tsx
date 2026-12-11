import React from 'react';
import { listQuotes } from '@/server/commercial';
import { listClientAccounts, listSites } from '@/server/estate';
import { QuotesPageClient } from './QuotesPageClient';
import { getCurrentSession } from '@/server/identity';

export const dynamic = 'force-dynamic';

export default async function QuotesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  // Scopes every tenant-aware query below to the signed-in operator.
  const session = await getCurrentSession();
  const { status } = await searchParams;
  const [quotes, clientAccounts, sites] = await Promise.all([
    listQuotes(status),
    listClientAccounts(),
    listSites({ scope: session }),
  ]);

  return (
    <QuotesPageClient
      initialQuotes={quotes}
      clientAccounts={clientAccounts}
      sites={sites}
      currentStatus={status}
    />
  );
}
