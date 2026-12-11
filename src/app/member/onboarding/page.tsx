import { Suspense } from 'react';
import { TemplateMemberOnboarding } from '@/templates/member/TemplateMemberOnboarding';

export const metadata = {
  title: { absolute: 'Welcome to The Lobby | TAFM' },
  description: 'Personalise your TAFM Lobby intelligence and community experience.',
};

export default function MemberOnboardingPage() {
  return (
    <Suspense fallback={null}>
      <TemplateMemberOnboarding />
    </Suspense>
  );
}
