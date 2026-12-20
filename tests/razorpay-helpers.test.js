// tests/razorpay-helpers.test.js
import { describe, it, expect } from 'vitest';
import { createHmac } from 'node:crypto';
import {
  validateAmount,
  buildOrderPayload,
  buildPaymentLinkPayload,
  buildSubscriptionPayload,
  verifySignature,
  mapWebhookToDonation
} from '../js/razorpay-helpers.js';

describe('razorpay helpers', () => {
  it('validateAmount accepts positive integers', () => {
    expect(validateAmount('500')).toBe(500);
    expect(validateAmount(500)).toBe(500);
  });
  it('validateAmount rejects invalid input', () => {
    expect(validateAmount('')).toBeNull();
    expect(validateAmount('abc')).toBeNull();
    expect(validateAmount('-5')).toBeNull();
    expect(validateAmount('0')).toBeNull();
    expect(validateAmount('1000001')).toBeNull();
  });
  it('buildOrderPayload uses INR rupees', () => {
    const p = buildOrderPayload(500, 'Anna Danam', { name: 'A', email: 'a@b.c', phone: '123' });
    expect(p.amount).toBe(500);
    expect(p.currency).toBe('INR');
    expect(p.notes.purpose).toBe('Anna Danam');
  });
  it('buildPaymentLinkPayload builds link body', () => {
    const p = buildPaymentLinkPayload(1101, 'Sponsor a Homam', { name: 'A' });
    expect(p.amount).toBe(1101);
    expect(p.description).toBe('Sponsor a Homam');
  });
  it('buildSubscriptionPayload multiplies to paise', () => {
    const p = buildSubscriptionPayload(101, 'monthly', { name: 'A' });
    expect(p.plan.period).toBe('monthly');
    expect(p.plan.interval).toBe(1);
    expect(p.plan.item.amount).toBe(10100);
  });
  it('buildOrderPayload prefixes purpose with the trust when given', () => {
    expect(buildOrderPayload(500, 'Anna Danam', {}, 'A').notes.purpose).toBe('Trust A \u00b7 Anna Danam');
    expect(buildOrderPayload(500, 'Anna Danam', {}, 'B').notes.purpose).toBe('Trust B \u00b7 Anna Danam');
    expect(buildOrderPayload(500, 'Anna Danam', {}).notes.purpose).toBe('Anna Danam');
  });
  it('verifySignature returns true for matching HMAC', () => {
    const body = '{"hello":"world"}';
    const secret = 'sk_test_abc';
    const sig = createHmac('sha256', secret).update(body).digest('hex');
    expect(verifySignature(secret, body, sig)).toBe(true);
    expect(verifySignature(secret, body, 'deadbeef')).toBe(false);
  });
  it('mapWebhookToDonation maps payment.captured', () => {
    const evt = {
      event: 'payment.captured',
      payload: { payment: { entity: {
        id: 'pay_1', order_id: 'ord_1', amount: 50000, currency: 'INR',
        notes: { purpose: 'Anna Danam', donor_name: 'A', donor_email: 'a@b.c', donor_phone: '123' }
      } } }
    };
    const row = mapWebhookToDonation(evt);
    expect(row.payment_id).toBe('pay_1');
    expect(row.order_id).toBe('ord_1');
    expect(row.amount).toBe(500);
    expect(row.method).toBe('once');
    expect(row.status).toBe('captured');
  });
  it('mapWebhookToDonation maps subscription.charged', () => {
    const evt = {
      event: 'subscription.charged',
      payload: { subscription: { entity: { id: 'sub_1' } }, payment: { entity: {
        id: 'pay_2', amount: 10100, currency: 'INR', notes: { purpose: 'Monthly Seva' }
      } } }
    };
    const row = mapWebhookToDonation(evt);
    expect(row.subscription_id).toBe('sub_1');
    expect(row.payment_id).toBe('pay_2');
    expect(row.amount).toBe(101);
    expect(row.method).toBe('auto');
  });
  it('mapWebhookToDonation returns null for unhandled events', () => {
    expect(mapWebhookToDonation({ event: 'payment.authorized' })).toBeNull();
  });
});