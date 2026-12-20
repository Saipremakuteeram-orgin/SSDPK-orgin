import { describe, it, expect } from 'vitest';
import { buildReceiptNo, fyForDate, signReceiptLink, verifyReceiptLink, trustDetails } from '../api/donors/_receipt-utils.cjs';

describe('donor receipt utils', () => {
  it('computes FY for date', () => {
    expect(fyForDate('2026-04-01')).toBe('2026-27');
    expect(fyForDate('2026-03-31')).toBe('2025-26');
  });

  it('builds receipt number', () => {
    expect(buildReceiptNo('A', '2026-05-10', 1)).toBe('SSDPK/A/2026-27/0001');
  });

  it('signs and verifies receipt link', () => {
    process.env.RECEIPT_SIGNING_SECRET = 'secret';
    const signed = signReceiptLink('tok123', 1710000000000, 1000);
    expect(signed.exp).toBe(1710000001000);
    expect(verifyReceiptLink('tok123', signed.exp, signed.sig, 1710000000500)).toBe(true);
    expect(verifyReceiptLink('tok123', signed.exp, 'bad', 1710000000500)).toBe(false);
  });

  it('returns trust details from env placeholders/defaults', () => {
    const a = trustDetails('A');
    expect(a.name).toMatch(/Sri Sai Dharma/);
    expect(a.panEnv).toBe('TRUST_A_PAN');
  });
});
