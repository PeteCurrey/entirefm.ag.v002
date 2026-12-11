import { TemplateNotifications } from '@/templates/discovery/TemplateNotifications';

export const metadata = {
  title: { absolute: 'Notifications | The Lobby — TAFM' },
  description: 'Your Lobby activity, discussion replies, and compliance alerts.',
  robots: { index: false, follow: false },
};

export default function NotificationsPage() {
  return <TemplateNotifications />;
}
