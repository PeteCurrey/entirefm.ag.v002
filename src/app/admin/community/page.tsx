import { TemplateCommunityAdmin } from '@/templates/community/TemplateCommunityAdmin';

export const metadata = {
  title: { absolute: 'Community Moderation Desk | TAFM Staff Admin' },
  robots: { index: false, follow: false },
};

export default function CommunityAdminPage() {
  return <TemplateCommunityAdmin />;
}
