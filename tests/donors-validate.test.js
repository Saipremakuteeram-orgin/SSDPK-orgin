// tests/donors-validate.test.js
// Guards api/donors/_validate.cjs — the shared validator for the donor
// contributions register (public form + admin entry). Pure functions only,
// no network/Supabase.
import { describe, it, expect } from 'vitest';
import {
  validateDonorPayload,
  validateDonorPatch,
  CONCERN_MODES,
  TRUSTS,
  MAX_AMOUNT,
  MAX_REMARKS
} from '../api/donors/_validate.cjs';

const valid = {
  trust: 'A',
  donor_name: 'Ravi Kumar',
  phone: '9876543210',
  email: 'ravi@example.com',
  address_street: '12 Temple Street',
  address_city: 'Karur',
  address_state: 'Tamil Nadu',
  address_pincode: '639001',
  pan: 'ABCDE1234F',
  amount: 2500,
  donation_date: '2026-12-01',
  concern_mode: 'from_bank',
  remarks: 'Sunday offering',
  receipt_80g: true
};

describe('donor validator constants', () => {
  it('exposes the approved concern modes and trusts', () => {
    expect(CONCERN_MODES).toEqual(['with_concern', 'from_bank', 'without_concern']);
    expect(TRUSTS).toEqual(['A', 'B']);
    expect(MAX_AMOUNT).toBe(100000000);
    expect(MAX_REMARKS).toBe(500);
  });
});

describe('validateDonorPayload — required fields', () => {
  it('rejects an empty body with all required errors', () => {
    const r = validateDonorPayload({});
    expect(r.ok).toBe(false);
    expect(r.errors).toContain('trust is required');
    expect(r.errors).toContain('donor_name is required');
    expect(r.errors).toContain('amount is required');
    expect(r.errors).toContain('donation_date is required');
    expect(r.errors).toContain('concern_mode is required');
  });

  it('accepts the full valid payload and normalizes it', () => {
    const r = validateDonorPayload(valid);
    expect(r.ok).toBe(true);
    expect(r.errors).toEqual([]);
    expect(r.value).toEqual({
      trust: 'A',
      donor_name: 'Ravi Kumar',
      phone: '9876543210',
      email: 'ravi@example.com',
      address_street: '12 Temple Street',
      address_city: 'Karur',
      address_state: 'Tamil Nadu',
      address_pincode: '639001',
      pan: 'ABCDE1234F',
      amount: 2500,
      donation_date: '2026-12-01',
      concern_mode: 'from_bank',
      remarks: 'Sunday offering',
      receipt_80g: true
    });
  });

  it('accepts a minimal payload with only required fields', () => {
    const r = validateDonorPayload({
      trust: 'B',
      donor_name: '  Anbu  ',
      amount: '100.50',
      donation_date: '2026-11-30',
      concern_mode: 'without_concern'
    });
    expect(r.ok).toBe(true);
    expect(r.value.donor_name).toBe('Anbu');
    expect(r.value.amount).toBe(100.5);
    expect(r.value.trust).toBe('B');
    expect(r.value.receipt_80g).toBe(false);
    expect(r.value.phone).toBeUndefined();
    expect(r.value.remarks).toBeUndefined();
  });
});

describe('validateDonorPayload — field rules', () => {
  it('rejects unknown trust values (case-normalized input is accepted)', () => {
    expect(validateDonorPayload({ ...valid, trust: 'C' }).ok).toBe(false);
    const lower = validateDonorPayload({ ...valid, trust: 'b' });
    expect(lower.ok).toBe(true);
    expect(lower.value.trust).toBe('B');
  });

  it('trims donor_name and enforces a max length', () => {
    expect(validateDonorPayload({ ...valid, donor_name: '   ' }).ok).toBe(false);
    const long = validateDonorPayload({ ...valid, donor_name: 'x'.repeat(121) });
    expect(long.ok).toBe(false);
    expect(long.errors.join(' ')).toMatch(/donor_name/);
  });

  it('rejects non-positive and oversized amounts, accepts numeric strings', () => {
    expect(validateDonorPayload({ ...valid, amount: 0 }).ok).toBe(false);
    expect(validateDonorPayload({ ...valid, amount: -5 }).ok).toBe(false);
    expect(validateDonorPayload({ ...valid, amount: 'abc' }).ok).toBe(false);
    expect(validateDonorPayload({ ...valid, amount: NaN }).ok).toBe(false);
    expect(validateDonorPayload({ ...valid, amount: MAX_AMOUNT + 0.01 }).ok).toBe(false);
    expect(validateDonorPayload({ ...valid, amount: '99.999' }).value.amount).toBe(100);
    expect(validateDonorPayload({ ...valid, amount: MAX_AMOUNT }).ok).toBe(true);
  });

  it('validates donation_date format, calendar validity, and no future dates', () => {
    expect(validateDonorPayload({ ...valid, donation_date: '01-12-2026' }).ok).toBe(false);
    expect(validateDonorPayload({ ...valid, donation_date: '2026-13-01' }).ok).toBe(false);
    expect(validateDonorPayload({ ...valid, donation_date: '2026-02-30' }).ok).toBe(false);
    expect(validateDonorPayload({ ...valid, donation_date: 'not-a-date' }).ok).toBe(false);
    const tomorrow = new Date(Date.now() + 48 * 3600 * 1000).toISOString().slice(0, 10);
    expect(validateDonorPayload({ ...valid, donation_date: tomorrow }).ok).toBe(false);
    const today = new Date().toISOString().slice(0, 10);
    expect(validateDonorPayload({ ...valid, donation_date: today }).ok).toBe(true);
  });

  it('rejects unknown concern_mode values', () => {
    expect(validateDonorPayload({ ...valid, concern_mode: 'cash' }).ok).toBe(false);
    expect(validateDonorPayload({ ...valid, concern_mode: 'With concern' }).ok).toBe(false);
    expect(validateDonorPayload({ ...valid, concern_mode: 'with_concern' }).ok).toBe(true);
  });

  it('validates optional phone format and drops empty values', () => {
    expect(validateDonorPayload({ ...valid, phone: '' }).value.phone).toBeUndefined();
    expect(validateDonorPayload({ ...valid, phone: '   ' }).value.phone).toBeUndefined();
    expect(validateDonorPayload({ ...valid, phone: '+91 98765 43210' }).ok).toBe(true);
    expect(validateDonorPayload({ ...valid, phone: '12345' }).ok).toBe(false);
    expect(validateDonorPayload({ ...valid, phone: 'call me' }).ok).toBe(false);
    expect(validateDonorPayload({ ...valid, phone: '9876543210123456' }).ok).toBe(false);
  });

  it('validates optional email and pincode', () => {
    expect(validateDonorPayload({ ...valid, email: 'bad@' }).ok).toBe(false);
    expect(validateDonorPayload({ ...valid, email: '' }).value.email).toBeUndefined();
    expect(validateDonorPayload({ ...valid, address_pincode: '63900' }).ok).toBe(false);
    expect(validateDonorPayload({ ...valid, address_pincode: '639001' }).ok).toBe(true);
    expect(validateDonorPayload({ ...valid, address_pincode: '' }).value.address_pincode).toBeUndefined();
  });

  it('normalizes PAN to uppercase and rejects malformed PANs', () => {
    expect(validateDonorPayload({ ...valid, pan: 'abcde1234f' }).value.pan).toBe('ABCDE1234F');
    expect(validateDonorPayload({ ...valid, pan: 'ABCDE1234' }).ok).toBe(false);
    expect(validateDonorPayload({ ...valid, pan: '1234567890' }).ok).toBe(false);
    expect(validateDonorPayload({ ...valid, pan: '' }).value.pan).toBeUndefined();
  });

  it('enforces remarks length and drops empty remarks', () => {
    expect(validateDonorPayload({ ...valid, remarks: '  ' }).value.remarks).toBeUndefined();
    expect(validateDonorPayload({ ...valid, remarks: 'x'.repeat(MAX_REMARKS + 1) }).ok).toBe(false);
    expect(validateDonorPayload({ ...valid, remarks: 'x'.repeat(MAX_REMARKS) }).ok).toBe(true);
  });

  it('accepts receipt_80g as boolean or string and defaults to false', () => {
    expect(validateDonorPayload({ ...valid, receipt_80g: 'true' }).value.receipt_80g).toBe(true);
    expect(validateDonorPayload({ ...valid, receipt_80g: 'false' }).value.receipt_80g).toBe(false);
    expect(validateDonorPayload({ ...valid, receipt_80g: true }).value.receipt_80g).toBe(true);
    expect(validateDonorPayload({ ...valid, receipt_80g: 'yes' }).ok).toBe(false);
    expect(validateDonorPayload({ ...valid, receipt_80g: undefined }).value.receipt_80g).toBe(false);
  });

  it('ignores unknown fields instead of failing', () => {
    const r = validateDonorPayload({ ...valid, hacker_field: 'x', __proto__: { x: 1 } });
    expect(r.ok).toBe(true);
    expect(r.value.hacker_field).toBeUndefined();
  });
});

describe('validateDonorPatch — partial updates', () => {
  it('requires an id', () => {
    const r = validateDonorPatch({ amount: 100 });
    expect(r.ok).toBe(false);
    expect(r.errors).toContain('id is required');
  });

  it('rejects a patch with no updatable fields', () => {
    const r = validateDonorPatch({ id: 'abc' });
    expect(r.ok).toBe(false);
    expect(r.errors.join(' ')).toMatch(/No updatable fields/);
  });

  it('validates only the provided fields and applies the same rules', () => {
    const ok = validateDonorPatch({ id: 'abc', amount: '500', concern_mode: 'with_concern' });
    expect(ok.ok).toBe(true);
    expect(ok.value).toEqual({ amount: 500, concern_mode: 'with_concern' });

    const bad = validateDonorPatch({ id: 'abc', amount: -1 });
    expect(bad.ok).toBe(false);
    expect(bad.errors.join(' ')).toMatch(/amount/);

    const badMode = validateDonorPatch({ id: 'abc', concern_mode: 'cash' });
    expect(badMode.ok).toBe(false);

    const badTrust = validateDonorPatch({ id: 'abc', trust: 'C' });
    expect(badTrust.ok).toBe(false);
  });

  it('allows clearing optional fields with null or empty string', () => {
    const r = validateDonorPatch({ id: 'abc', remarks: null, phone: '', pan: null, email: null });
    expect(r.ok).toBe(true);
    expect(r.value).toEqual({ remarks: null, phone: null, pan: null, email: null });
  });

  it('keeps id out of the value object', () => {
    const r = validateDonorPatch({ id: 'abc', donor_name: 'New Name' });
    expect(r.ok).toBe(true);
    expect(r.value.id).toBeUndefined();
    expect(r.value.donor_name).toBe('New Name');
  });

  it('rejects patching required fields to empty', () => {
    expect(validateDonorPatch({ id: 'abc', donor_name: '  ' }).ok).toBe(false);
    expect(validateDonorPatch({ id: 'abc', trust: '' }).ok).toBe(false);
    expect(validateDonorPatch({ id: 'abc', donation_date: 'bad' }).ok).toBe(false);
  });
});
