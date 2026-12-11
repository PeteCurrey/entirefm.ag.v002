import { TemplateComplianceIntelligence } from '@/templates/discovery/TemplateComplianceIntelligence';

export const metadata = {
  title: { absolute: 'Compliance Watch | The Lobby — TAFM' },
  description: 'Statutory compliance updates, deadlines, Building Safety Act requirements, and risk mitigation tools.',
};

export default function CompliancePage() {
  return <TemplateComplianceIntelligence />;
}
