import type { Metadata } from 'next';
import { TemplateMembersDirectory } from '@/templates/discovery/TemplateMembersDirectory';

export const metadata: Metadata = {
  title: { absolute: 'Certified Practitioners Directory | TAFM Academy' },
  description:
    'Search certified FM professionals who have completed TAFM Academy learning paths and passed proctored compliance assessments.',
  openGraph: {
    title: 'Certified Practitioners Directory | TAFM Academy',
    description:
      'Search certified FM professionals who have completed TAFM Academy learning paths and passed proctored compliance assessments.',
  },
};

export default function AcademyDirectoryPage() {
  return <TemplateMembersDirectory />;
}
