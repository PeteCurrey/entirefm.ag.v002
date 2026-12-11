import { TemplateMemberSignIn } from '@/templates/member/TemplateMemberSignIn';

export const metadata = {
  title: { absolute: 'Sign In | The Lobby — TAFM' },
  description: 'Sign in to your Lobby Member account.',
  robots: { index: false, follow: false },
};

export default function SignInPage() {
  return <TemplateMemberSignIn />;
}
