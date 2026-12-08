'use client';

import { useTranslations } from 'next-intl';
import { LanguageCard } from '@/features/language-settings/language-card';
import { ProfileCard } from '@/features/profile/profile-card';
import { SessionsCard } from '@/features/sessions/sessions-card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs';

export function SettingsTabs() {
  const t = useTranslations('settings.tabs');
  return (
    <Tabs defaultValue="profile" className="flex flex-col gap-5">
      <TabsList>
        <TabsTrigger value="profile">{t('profile')}</TabsTrigger>
        <TabsTrigger value="security">{t('security')}</TabsTrigger>
      </TabsList>
      <TabsContent value="profile" className="flex flex-col gap-5">
        <ProfileCard />
        <LanguageCard />
      </TabsContent>
      <TabsContent value="security">
        <SessionsCard />
      </TabsContent>
    </Tabs>
  );
}
