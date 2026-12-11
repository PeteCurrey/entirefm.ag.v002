import { Suspense } from 'react';
import { TemplateMembersDirectory } from '@/templates/discovery/TemplateMembersDirectory';

export const metadata = {
  title: { absolute: 'Practitioner Directory | The Lobby — TAFM' },
  description: 'Connect directly with verified UK facilities managers, hard FM engineers, and compliance leaders.',
};

export default function MembersDirectoryPage() {
  return (
    <Suspense fallback={null}>
      <TemplateMembersDirectory />
    </Suspense>
  );
}
