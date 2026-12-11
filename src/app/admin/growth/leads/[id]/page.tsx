import { Metadata } from 'next';
import Link from 'next/link';
import { getLeadById } from '@/server/growth/store';
import { LeadStatusActionBar } from '@/components/admin/growth/LeadStatusActionBar';
import {
  Users,
  MapPin,
  Briefcase,
  Compass,
  ArrowRight,
  Globe,
  Tag,
  CheckCircle2,
  Calendar,
  Layers,
  FileText,
  Clock,
  Sparkles,
} from 'lucide-react';

export const metadata: Metadata = {
  title: { absolute: 'Lead Commercial Journey & Attribution — TAFM CAFM' },
  robots: { index: false, follow: false, nocache: true },
};

export const dynamic = 'force-dynamic';

export default async function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params;
  const lead = await getLeadById(resolvedParams.id);

  if (!lead) {
    return (
      <div className="space-y-6">
        <div className="rounded-[8px] border border-[#E4E7ED] bg-[#FFFFFF] p-12 text-center space-y-4">
          <h2 className="text-lg font-light text-[#0b132b]">Lead Record Not Found</h2>
          <p className="text-[12.5px] text-[#566378]">
            No inbound record matches enquiry ID &ldquo;{resolvedParams.id}&rdquo;.
          </p>
          <Link
            href="/admin/growth/leads"
            className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#E4E7ED] bg-[#FFFFFF] px-3.5 py-2 text-[12px] font-normal text-[#0b132b] hover:bg-[#FBFBFA] transition-all"
          >
            ← Back to Leads Directory
          </Link>
        </div>
      </div>
    );
  }

  const journey = lead.journey_trail || [];

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E4E7ED] pb-5">
        <div>
          <div className="text-[10.5px] font-normal uppercase tracking-wider text-[#FF7A00]">
            COMMERCIAL JOURNEY &amp; ATTRIBUTION INTELLIGENCE
          </div>
          <h1 className="text-2xl font-extralight text-[#0b132b] tracking-tight mt-0.5">
            {lead.name}
          </h1>
          <div className="flex items-center gap-3 text-[12px] text-[#566378] mt-1 font-normal">
            <span>Ref: {lead.enquiry_id}</span>
            <span>·</span>
            <span>{new Date(lead.received_at).toLocaleString('en-GB')}</span>
            {lead.company && (
              <>
                <span>·</span>
                <span className="text-[#0b132b] font-sans font-normal">{lead.company}</span>
              </>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/admin/growth/leads"
            className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#E4E7ED] bg-[#FFFFFF] px-3 py-1.5 text-[12px] font-normal text-[#566378] hover:border-[#CFD5E0] hover:text-[#0b132b] transition-all"
          >
            ← Back to Leads
          </Link>
        </div>
      </div>

      {/* Main Grid Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Prospect Details, Requirement & Journey Trail */}
        <div className="lg:col-span-8 space-y-6">
          {/* Prospect Profile */}
          <div className="rounded-[8px] border border-[#E4E7ED] bg-[#FFFFFF] p-6 shadow-xs space-y-4">
            <h3 className="text-[11px] font-normal text-[#566378] uppercase tracking-wider border-b border-[#E4E7ED] pb-2.5">
              Prospect Profile &amp; Contact
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[12.5px]">
              <div>
                <span className="text-[#9A9A95] block text-[10.5px] uppercase font-normal">Full Name</span>
                <span className="text-[#0b132b] font-normal">{lead.name}</span>
              </div>
              <div>
                <span className="text-[#9A9A95] block text-[10.5px] uppercase font-normal">Company / Organisation</span>
                <span className="text-[#0b132b] font-normal">{lead.company || 'Not provided'}</span>
              </div>
              <div>
                <span className="text-[#9A9A95] block text-[10.5px] uppercase font-normal">Direct Email</span>
                <span className="text-[#0b132b] font-normal">{lead.email}</span>
              </div>
              <div>
                <span className="text-[#9A9A95] block text-[10.5px] uppercase font-normal">Telephone Contact</span>
                <span className="text-[#0b132b] font-normal">{lead.phone || 'Not provided'}</span>
              </div>
            </div>
          </div>

          {/* Service Requirement Brief */}
          <div className="rounded-[8px] border border-[#E4E7ED] bg-[#FFFFFF] p-6 shadow-xs space-y-4">
            <h3 className="text-[11px] font-normal text-[#566378] uppercase tracking-wider border-b border-[#E4E7ED] pb-2.5">
              Service Requirement &amp; Scope
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[12.5px]">
              <div>
                <span className="text-[#9A9A95] block text-[10.5px] uppercase font-normal">Primary Service</span>
                <span className="text-[#0b132b] font-normal">{lead.service || 'Planned PPM & Hard Facilities Management'}</span>
              </div>
              <div>
                <span className="text-[#9A9A95] block text-[10.5px] uppercase font-normal">Estate Site / Location</span>
                <span className="text-[#0b132b] font-normal">{lead.location || 'United Kingdom'}</span>
              </div>
            </div>

            {lead.message && (
              <div className="pt-2">
                <span className="text-[#9A9A95] block text-[10.5px] uppercase font-normal mb-1">Prospect Submission Notes</span>
                <p className="text-[#0b132b] bg-[#FBFBFA] p-4 rounded-[6px] border border-[#E4E7ED] text-[12.5px] leading-relaxed whitespace-pre-wrap">
                  {lead.message}
                </p>
              </div>
            )}
          </div>

          {/* Chronological Journey Trail */}
          <div className="rounded-[8px] border border-[#E4E7ED] bg-[#FFFFFF] p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b border-[#E4E7ED] pb-2.5">
              <h3 className="text-[11px] font-normal text-[#566378] uppercase tracking-wider">
                Multi-Touch Attribution Journey Trail
              </h3>
              <span className="font-normal text-[11px] text-[#9A9A95]">
                {journey.length > 0 ? `${journey.length} Touchpoints` : 'Direct Submission'}
              </span>
            </div>

            {journey.length === 0 ? (
              <div className="p-6 text-center text-[#566378] text-[12.5px] bg-[#FBFBFA] rounded-[6px] border border-[#E4E7ED]">
                Direct Path: Prospect landed on <code className="font-normal text-[#0b132b]">{lead.landing_page || '/contact-us'}</code> and completed enquiry.
              </div>
            ) : (
              <div className="relative pl-6 space-y-4 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-px before:bg-[#E4E7ED]">
                {journey.map((step, idx) => (
                  <div key={idx} className="relative group">
                    <div className="absolute -left-[27px] top-1.5 h-2 w-2 rounded-full bg-[#FF7A00] border-2 border-[#FFFFFF] shadow-xs" />
                    <div className="bg-[#FBFBFA] border border-[#E4E7ED] p-3.5 rounded-[6px] text-[12.5px] space-y-1 hover:border-[#CFD5E0] transition-colors">
                      <div className="flex items-center justify-between">
                        <span className="font-normal text-[#0b132b]">
                          Step {idx + 1}: <code className="font-normal text-[11.5px] text-[#566378]">{step.path}</code>
                        </span>
                        <span className="text-[10px] font-normal text-[#9A9A95] uppercase">
                          {step.pageType || 'page'}
                        </span>
                      </div>
                      <div className="text-[11.5px] text-[#566378]">
                        {step.path.includes('/tools/') ? (
                          <span className="text-[#15803D]">Interactive Tool Interacted</span>
                        ) : step.path.includes('/resources/') ? (
                          <span className="text-[#1D4ED8]">Knowledge Resource Read</span>
                        ) : step.path.includes('/post/') ? (
                          <span className="text-[#566378]">Blog Article Engaged</span>
                        ) : (
                          <span>Commercial Site Page</span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Qualification Context Rail & Actions */}
        <div className="lg:col-span-4 space-y-6">
          {/* Status & Action Bar */}
          <LeadStatusActionBar
            leadId={lead.enquiry_id || lead.id}
            currentStatus={lead.qualification_status || 'NEW'}
          />

          {/* Qualification Intelligence Rail */}
          <div className="rounded-[8px] border border-[#E4E7ED] bg-[#FFFFFF] p-5 space-y-4 shadow-xs">
            <h3 className="text-[11px] font-normal text-[#566378] uppercase tracking-wider border-b border-[#E4E7ED] pb-2">
              Commercial Qualification Fit
            </h3>
            <div className="space-y-3 text-[12px]">
              <div className="flex justify-between py-1 border-b border-[#E4E7ED]">
                <span className="text-[#566378]">Account Potential:</span>
                <span className="text-[#0b132b] font-medium">Commercial Estate / Multi-Site</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#E4E7ED]">
                <span className="text-[#566378]">Service Fit:</span>
                <span className="text-[#15803D] font-medium">High Match (Hard FM)</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#E4E7ED]">
                <span className="text-[#566378]">Channel Source:</span>
                <span className="font-normal text-[#0b132b]">{lead.marketing_channel || 'ORGANIC_SEARCH'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#E4E7ED]">
                <span className="text-[#566378]">First Touch:</span>
                <span className="font-normal text-[#0b132b] truncate max-w-[140px]">{lead.first_touch_url || lead.landing_page || '/'}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-[#566378]">Conversion Form:</span>
                <span className="font-normal text-[#0b132b] truncate max-w-[140px]">{lead.conversion_page || '/contact-us'}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

