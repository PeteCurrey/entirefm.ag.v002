import React from 'react';
import type { Metadata } from 'next';
import { listServiceRequests } from '@/server/work';
import { ServiceRequestsPageClient } from './ServiceRequestsPageClient';
import { getCurrentSession } from '@/server/identity';

export const metadata: Metadata = {
  title: { absolute: 'Service Requests & Helpdesk | TAFM Operations' },
  description: 'Incoming helpdesk requests, fault logging, initial triage, and work order conversion.',
};

export const dynamic = 'force-dynamic';

export default async function ServiceRequestsPage() {
  // Scopes every tenant-aware query below to the signed-in operator.
  const session = await getCurrentSession();
  const requests = await listServiceRequests({ scope: session });

  return <ServiceRequestsPageClient initialRequests={requests} />;
}
