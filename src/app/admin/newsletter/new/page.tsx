import { Metadata } from 'next';
import CampaignComposerPage from '../[id]/page';

export const metadata: Metadata = { title: 'New Campaign | TAFM Admin' };

export default function NewCampaignPage() {
  return <CampaignComposerPage />;
}
