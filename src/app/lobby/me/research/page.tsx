import { Suspense } from 'react';
import { TemplateMemberResearchLibrary } from '@/templates/member/TemplateMemberResearchLibrary';

export const metadata = {
  title: { absolute: 'My Research Library | The Lobby · TAFM' },
  description: 'Access your private saved Ask The Lobby research reports and download branded TAFM briefings.',
};

export default function MemberResearchLibraryPage() {
  return (
    <Suspense fallback={null}>
      <TemplateMemberResearchLibrary />
    </Suspense>
  );
}
