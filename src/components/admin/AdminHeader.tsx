'use client';

import React from 'react';
import Link from 'next/link';
import { UserSession } from '@/server/identity';
import { Search, Plus, ExternalLink } from 'lucide-react';
import { AnalyticsTopNavButton } from './AnalyticsTopNavButton';
import { LeadInboxButton } from './LeadInboxButton';
import { NotificationCentreDropdown } from './NotificationCentreDropdown';
import { GlobalCreateDropdown } from './GlobalCreateDropdown';

export function AdminHeader({ session }: { session: UserSession }) {
  const triggerCommandPalette = () => {
    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'k', metaKey: true, bubbles: true })
    );
  };

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[#E4E7ED] bg-[#FFFFFF] px-6">

      {/* Global Search & Telemetry */}
      <div className="flex items-center gap-4 flex-1 max-w-2xl">
        <button
          onClick={triggerCommandPalette}
          className="flex items-center gap-3 w-full max-w-md rounded-[6px] border border-[#E4E7ED] bg-[#FBFBFA] px-3 py-1.5 text-left text-[12.5px] text-[#566378] transition-all hover:border-[#CFD5E0] hover:bg-[#FFFFFF] hover:text-[#0b132b]"
        >
          <Search className="h-3.5 w-3.5 text-[#9A9A95] shrink-0" />
          <span className="truncate">Search sites, assets, jobs, engineers, documents…</span>
          <kbd className="ml-auto shrink-0 rounded-[4px] border border-[#E4E7ED] bg-[#FFFFFF] px-1.5 py-0.5 font-normal text-[10px] text-[#9A9A95]">
            ⌘K
          </kbd>
        </button>

        <div className="hidden items-center gap-2 lg:flex">
          <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#BBF7D0] bg-[#F0FDF4] px-2 py-0.5 text-[10px] text-[#15803D] font-normal">
            <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A] animate-pulse" />
            TELEMETRY ACTIVE
          </span>
        </div>
      </div>

      {/* Right Controls, Analytics, Leads & Notifications */}
      <div className="flex items-center gap-2 sm:gap-2.5">
        {/* Real Website Analytics */}
        <AnalyticsTopNavButton />

        {/* Inbound Leads / Enquiry Inbox */}
        <LeadInboxButton />

        {/* Central Notification Centre */}
        <NotificationCentreDropdown />

        <div className="h-4 w-px bg-[#E4E7ED]" />

        {/* Global Authoritative Creation Menu */}
        <GlobalCreateDropdown session={session} />

        {/* Public Site Link */}
        <Link
          href="/"
          target="_blank"
          className="inline-flex items-center gap-1 text-[12px] font-normal text-[#566378] hover:text-[#0b132b] transition-colors"
        >
          <span className="hidden md:inline">Public Site</span>
          <ExternalLink className="h-3.5 w-3.5 text-[#9A9A95]" />
        </Link>

        <div className="h-4 w-px bg-[#E4E7ED]" />

        {/* User Role Badge */}
        <div className="flex items-center gap-1.5">
          <div className="h-2 w-2 rounded-full bg-[#FF7A00]" />
          <span className="text-[11.5px] font-normal text-[#566378]">
            {session.role}
          </span>
        </div>
      </div>
    </header>
  );
}
