import { TemplatePulseArchive } from '@/templates/discovery/TemplatePulseArchive';

export const metadata = {
  title: { absolute: 'The Pulse & FM Data | The Lobby — TAFM' },
  description: 'Empirical industry benchmarks and first-party sentiment from UK facilities leaders.',
};

export default function PulsePage() {
  return <TemplatePulseArchive />;
}
