import { TemplateEventsDirectory } from '@/templates/discovery/TemplateEventsDirectory';

export const metadata = {
  title: { absolute: 'Worth Attending | The Lobby Events — TAFM' },
  description: 'Curated UK facilities management exhibitions, regulator briefings, and technical symposia.',
};

export default function EventsPage() {
  return <TemplateEventsDirectory />;
}
