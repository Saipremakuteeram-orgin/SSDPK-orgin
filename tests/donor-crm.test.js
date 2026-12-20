import { describe, it, expect } from 'vitest';
import { buildCrmDonationPayload } from '../api/donors/_crm.cjs';

describe('donor crm payload', () => {
  it('maps donor row to CRM donation payload', () => {
    const row = { id:'d1', trust:'A', donor_name:'Ravi', amount:1000, donation_date:'2026-05-10', phone:'9999', email:'r@example.com', receipt_80g:true, concern_mode:'with_concern', remarks:'note' };
    const payload = buildCrmDonationPayload(row);
    expect(payload.donation.payment_id).toBe('manual_d1');
    expect(payload.donation.amount).toBe(1000);
    expect(payload.donation.trust).toBe('A');
    expect(payload.donation.method).toBe('once');
    expect(payload.donation.status).toBe('captured');
    expect(payload.donation.purpose).toContain('Trust A');
  });
});
