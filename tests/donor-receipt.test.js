import { describe, it, expect } from 'vitest';
import { ensureReceiptSnapshot, buildReceiptHtml } from '../api/donors/_receipt.cjs';

describe('donor receipt', () => {
  it('builds snapshot with trust and donor fields', () => {
    const row = { id:'abc', trust:'A', donor_name:'Ravi', amount:1000, donation_date:'2026-05-10', phone:'9999999999', email:'r@example.com', address_street:'S', address_city:'C', address_state:'TN', address_pincode:'600001', pan:'ABCDE1234F', concern_mode:'with_concern', remarks:'note', receipt_80g:true };
    const patch = ensureReceiptSnapshot(row, 'SSDPK/A/2026-27/0001');
    expect(patch.receipt_no).toBe('SSDPK/A/2026-27/0001');
    expect(patch.receipt_snapshot.donor_name).toBe('Ravi');
    expect(patch.receipt_snapshot.trust_code).toBe('A');
    expect(patch.receipt_snapshot.amount).toBe(1000);
  });

  it('builds receipt html containing key fields', () => {
    const row = { id:'abc', trust:'A', donor_name:'Ravi', amount:1000, donation_date:'2026-05-10', receipt_no:'SSDPK/A/2026-27/0001', receipt_snapshot:{ donor_name:'Ravi', amount:1000, donation_date:'2026-05-10', trust_name:'Sri Sai Dharma Samrakshana Prema Kuteeram', trust_code:'A', receipt_no:'SSDPK/A/2026-27/0001', pan:'ABCDE1234F' } };
    const html = buildReceiptHtml(row);
    expect(html).toContain('Ravi');
    expect(html).toContain('SSDPK/A/2026-27/0001');
    expect(html).toContain('ABCDE1234F');
  });
});
