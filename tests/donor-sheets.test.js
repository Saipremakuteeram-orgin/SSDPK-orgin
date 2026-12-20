import { describe, it, expect } from 'vitest';
import { rowPayload } from '../api/donors/_sheets.cjs';

describe('donor sheets payload', () => {
  it('maps row for sheet upsert', () => {
    const p = rowPayload({ id:'1', trust:'A', donor_name:'Ravi', amount:100, receipt_80g:true, concern_mode:'with_concern' });
    expect(p.id).toBe('1');
    expect(p.trust).toBe('A');
    expect(p.amount).toBe(100);
    expect(p.receipt_80g).toBe('Yes');
  });
});
