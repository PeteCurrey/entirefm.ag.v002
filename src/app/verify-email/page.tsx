import { Suspense } from 'react';
import { TemplateVerifyEmail } from '@/templates/member/TemplateVerifyEmail';

export const metadata = {
  title: { absolute: 'Verify Your Email | The Lobby · TAFM' },
  description: 'Confirm your email address to activate your TAFM Lobby Membership.',
};

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={null}>
      <TemplateVerifyEmail />
    </Suspense>
  );
}
