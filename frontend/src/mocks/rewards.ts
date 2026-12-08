// Mock data MUST use exact contract field names and enum values.
// One reward per 10% milestone at or above the study's payment threshold (R-M4–R-M6).
import type { NotificationRow, RewardClaimRow, RewardRow } from '@contract/database.types';
import { mockTable } from '@/mocks/store';

const MOOD_STUDY = '11111111-1111-1111-1111-111111111111';
const STEPS_STUDY = '44444444-4444-4444-4444-444444444444';

function milestoneRewards(studyId: string, prefix: string, from: number, firstPence: number, stepPence: number, finalPence: number): RewardRow[] {
  const rows: RewardRow[] = [];
  for (let pct = from; pct <= 100; pct += 10) {
    const isFinal = pct === 100;
    const amount = isFinal ? finalPence : pct === from ? firstPence : stepPence;
    rows.push({
      id: `${prefix}-0000-0000-0000-${String(pct).padStart(12, '0')}`,
      study_id: studyId,
      title: isFinal ? 'Keep your wearable' : `£${amount / 100} voucher`,
      description: isFinal ? 'Keep the device, plus a final payment.' : null,
      reward_type: isFinal ? 'device' : 'voucher',
      completion_percent: pct,
      amount_pence: amount,
      created_at: '2026-11-01T10:00:00Z',
    });
  }
  return rows;
}

export const mockRewards: RewardRow[] = [
  // Threshold 20%: £20 at 20%, then £5 a step, device + £10 at 100%.
  ...milestoneRewards(MOOD_STUDY, 'f1111111', 20, 2000, 500, 1000),
  // Threshold 10%: £5 a step, device + £10 at 100%.
  ...milestoneRewards(STEPS_STUDY, 'f4444444', 10, 500, 500, 1000),
];

export const rewardsTable = mockTable<RewardRow>('kv6014.mockRewards', () => structuredClone(mockRewards));

/** Claims are created by the mock evaluate_progress when a milestone is reached (R-M8). */
export const rewardClaimsTable = mockTable<RewardClaimRow>('kv6014.mockRewardClaims', () => []);

export const notificationsTable = mockTable<NotificationRow>('kv6014.mockNotifications', () => []);
