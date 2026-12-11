import React from 'react';
import type { Metadata } from 'next';
import { getCurrentSession } from '@/server/identity';
import { redirect } from 'next/navigation';
import { listVaultDocuments } from '@/server/contractor/document-vault-service';
import { DocumentVaultClient } from '@/components/contractor/DocumentVaultClient';
import { ContractorDocCrossNav } from '@/components/contractor/ContractorDocCrossNav';

export const metadata: Metadata = {
  title: { absolute: 'Document Vault | TAFM Contractor Platform' },
  description: 'Secure, multi-version document repository for FM contractor insurances, accreditations, and policies.',
};

export const dynamic = 'force-dynamic';

export default async function ContractorDocumentsPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect('/login?redirect=/contractor/documents');
  }

  const isViewAs = !!session.viewAsContext?.isViewAs;
  if (session.orgType !== 'CONTRACTOR' && !isViewAs && session.orgType !== 'ENTIREFM') {
    redirect('/login?error=forbidden_contractor');
  }

  const orgId = session.orgId;
  const initialDocuments = await listVaultDocuments(
    {
      contractorOrgId: orgId,
      category: 'ALL',
      verificationState: 'ALL',
      expiryWindow: 'ALL',
    },
    session
  );

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <span className="text-[10px] uppercase tracking-widest text-brand-electric-bright font-bold">
          DIGITAL SUPPLY CHAIN INFRASTRUCTURE
        </span>
        <h1 className="text-2xl sm:text-3xl font-light text-[#0b132b] tracking-tight">
          Contractor Document Vault
        </h1>
        <p className="text-xs text-[#566378] font-light max-w-xl">
          Continuous record of statutory insurance policies, trade accreditations, RAMS samples, and company governance.
        </p>
      </div>

      {/* Cross-Nav Strip */}
      <ContractorDocCrossNav currentSection="documents" />

      <DocumentVaultClient initialDocuments={initialDocuments} orgId={orgId} />
    </div>
  );
}
