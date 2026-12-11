import { TemplateMemberJoin } from '@/templates/member/TemplateMemberJoin';

export const metadata = {
  title: { absolute: 'Become a Lobby Member | TAFM' },
  description: 'Create your free Lobby Member account and join the UK FM intelligence community.',
};

export default function JoinPage() {
  return <TemplateMemberJoin />;
}
