import React from 'react';
import type { Metadata } from 'next';
import { getCurrentSession, requireAdminSession } from '@/server/identity';
import { redirect } from 'next/navigation';
import { PlatformSettingsClient } from '@/components/admin/platform/PlatformSettingsClient';

export const metadata: Metadata = {
  title: { absolute: 'System Settings & Profile — TAFM CAFM' },
};

export const dynamic = 'force-dynamic';

export default async function PlatformSettingsPage() {
  const session = await getCurrentSession();

  if (!session) {
    redirect('/admin/login?next=/admin/platform/settings');
  }

  try {
    requireAdminSession(session);
  } catch {
    redirect('/admin/access-denied');
  }

  return <PlatformSettingsClient session={session} />;
}
