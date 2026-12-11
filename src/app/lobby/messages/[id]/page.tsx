import { TemplateMessagesInbox } from '@/templates/messages/TemplateMessagesInbox';

export const metadata = {
  title: { absolute: 'Conversation | The Lobby Messages — TAFM' },
  robots: { index: false, follow: false },
};

export default async function MessageThreadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TemplateMessagesInbox activeConversationId={id} />;
}
