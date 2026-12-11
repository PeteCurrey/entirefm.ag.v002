import { TemplateMessagesInbox } from '@/templates/messages/TemplateMessagesInbox';

export const metadata = {
  title: { absolute: 'Direct Messages | The Lobby — TAFM' },
  description: 'Confidential 1:1 professional communication between Lobby members.',
  robots: { index: false, follow: false },
};

export default function MessagesPage() {
  return <TemplateMessagesInbox />;
}
