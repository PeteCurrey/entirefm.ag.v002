import { TemplateRoomsDirectory } from '@/templates/rooms/TemplateRoomsDirectory';

export const metadata = {
  title: { absolute: 'Live Realtime Rooms | The Lobby — TAFM' },
  description: 'Live subject and event roundtables for UK facilities managers and engineers.',
};

export default function RoomsPage() {
  return <TemplateRoomsDirectory />;
}
