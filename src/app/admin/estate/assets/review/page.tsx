import React from 'react';
import { listAssetCandidates, listAssetDuplicates } from '@/server/ppm';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { AssetReviewClient } from './AssetReviewClient';

export const dynamic = 'force-dynamic';

export default async function AssetReviewPage() {
  const [candidates, duplicates] = await Promise.all([
    listAssetCandidates({ status: 'PENDING' }).catch(() => []),
    listAssetDuplicates({ status: 'PENDING' }).catch(() => []),
  ]);

  return (
    <div className="space-y-10">
      <AdminPageHeader
        category="Estate"
        title="Asset Review Desk"
        description="Review AI-extracted, field-discovered, and imported asset candidates before they become authoritative records."
      />

      <AssetReviewClient candidates={candidates} duplicates={duplicates} />
    </div>
  );
}
