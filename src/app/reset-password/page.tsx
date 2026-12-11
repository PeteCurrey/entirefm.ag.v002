import React from 'react';
import type { Metadata } from 'next';
import { TemplateMemberResetPassword } from '@/templates/member/TemplateMemberResetPassword';

export const metadata: Metadata = {
  title: { absolute: 'Choose New Password | The Lobby — TAFM' },
  description: 'Set a new password for your Lobby Member account.',
  robots: { index: false, follow: false },
};

export default function ResetPasswordPage() {
  return <TemplateMemberResetPassword />;
}
