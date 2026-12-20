import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { deliverReceipt } from '../api/donors/_deliver.cjs';

describe('deliverReceipt', () => {
  const prev = process.env.RESEND_API_KEY;
  beforeEach(() => { process.env.RESEND_API_KEY = 're_test'; });
  afterEach(() => { if (prev === undefined) delete process.env.RESEND_API_KEY; else process.env.RESEND_API_KEY = prev; });

  it('uses email channel by default', async () => {
    const sendDonationReceipt = vi.fn(async () => ({ ok: true }));
    const res = await deliverReceipt({}, { id: '1' }, { sendDonationReceipt });
    expect(sendDonationReceipt).toHaveBeenCalled();
    expect(res.ok).toBe(true);
  });

  it('skips when RESEND_API_KEY missing and no channel override', async () => {
    delete process.env.RESEND_API_KEY;
    const sendDonationReceipt = vi.fn(async () => ({ ok: true }));
    const res = await deliverReceipt({}, { id: '1' }, { sendDonationReceipt });
    expect(sendDonationReceipt).not.toHaveBeenCalled();
    expect(res.skipped).toBe(true);
  });
});
