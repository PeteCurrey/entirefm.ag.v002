import { TemplateCommunityHome } from '@/templates/community/TemplateCommunityHome';

export const metadata = {
  title: { absolute: 'The Lobby Community | TAFM' },
  description: 'UK Facilities Management technical roundtable and community forum for verified practitioners.',
};

export default function CommunityPage() {
  return <TemplateCommunityHome />;
}
