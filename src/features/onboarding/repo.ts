import 'server-only';
import { createClient } from '@/shared/supabase/server';
import type { OnboardingInput } from './domain';

/** Creates or updates the member's own row. Column grants stop members touching nucleo/role/status. */
export async function saveOnboarding(userId: string, exists: boolean, o: OnboardingInput): Promise<void> {
  const supabase = await createClient();
  const row = {
    display_name: o.displayName,
    phone: o.phone,
    exam_dates: o.examDates || null,
    slot_votes: o.slots,
    talks_to_customers: o.talksToCustomers,
    has_something_to_show: o.hasSomethingToShow,
    will_sell_or_pitch: o.willSellOrPitch,
    biggest_fear: o.biggestFear,
    consent_chat_analysis: o.consentChatAnalysis,
    consent_call_recording: o.consentCallRecording,
    onboarded_at: new Date().toISOString(),
  };
  const { error } = exists
    ? await supabase.from('members').update(row).eq('id', userId)
    : await supabase.from('members').insert({ id: userId, ...row });
  if (error) throw error;
}
