// tests/razorpay-api-helpers.test.js
// The Vercel serverless functions run as CommonJS and must require() a
// CommonJS helpers module (api/razorpay/_helpers.cjs). This guards the
// Defect-A fix: previously they required() an ESM file, which crashes.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createHmac } from 'node:crypto';
import { Readable } from 'node:stream';
import handler from '../api/razorpay.js';
import {
  validateAmount,
  buildOrderPayload,
  buildPaymentLinkPayload,
  buildSubscriptionPayload,
  verifySignature,
  mapWebhookToDonation
} from '../api/razorpay/_helpers.cjs';

describe('api/razorpay/_helpers.cjs (CommonJS, used by Vercel functions)', () => {
  it('is requireable as CommonJS and exposes validateAmount', () => {
    expect(validateAmount('500')).toBe(500);
    expect(validateAmount('abc')).toBeNull();
  });
  it('buildOrderPayload builds INR order body in rupees', () => {
    const p = buildOrderPayload(500, 'Anna Danam', { name: 'A', email: 'a@b.c', phone: '123' });
    expect(p.amount).toBe(500);
    expect(p.currency).toBe('INR');
    expect(p.notes.purpose).toBe('Anna Danam');
  });
  it('buildPaymentLinkPayload builds payment link body', () => {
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
});

describe('api/razorpay trust attribution (Task 8)', () => {
  let fetchMock;
  let ipCounter;

  function makeReq(action, body) {
    ipCounter += 1;
    const req = Readable.from([Buffer.from(JSON.stringify(body || {}))]);
    req.method = 'POST';
    req.url = '/api/razorpay/' + action;
    req.headers = {
      'content-type': 'application/json',
      'x-forwarded-for': '10.77.' + Math.floor(ipCounter / 250) + '.' + (ipCounter % 250 + 1)
    };
    req.socket = { remoteAddress: '127.0.0.1' };
    return req;
  }

  function makeRes() {
    return {
      statusCode: 200,
      body: null,
      headers: {},
      setHeader(k, v) { this.headers[k] = v; },
      status(code) { this.statusCode = code; return this; },
      json(obj) { this.body = obj; return this; },
      end() { return this; }
    };
  }

  async function post(action, body) {
    const res = makeRes();
    await handler(makeReq(action, body), res);
    return res;
  }

  function sentPayload() {
    return JSON.parse(fetchMock.mock.calls[0][1].body);
  }

  beforeEach(() => {
    ipCounter = 0;
    fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ id: 'res_test', short_url: 'https://rzp.io/l/test' })
    }));
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("order with trust 'A' prefixes notes purpose with 'Trust A · '", async () => {
    const res = await post('order', { amount: 500, purpose: 'Anna Danam', trust: 'A' });
    expect(res.statusCode).toBe(200);
    expect(sentPayload().notes.purpose).toBe('Trust A \u00b7 Anna Danam');
  });

  it("order with trust 'B' prefixes notes purpose with 'Trust B · '", async () => {
    const res = await post('order', { amount: 500, purpose: 'Anna Danam', trust: 'B' });
    expect(res.statusCode).toBe(200);
    expect(sentPayload().notes.purpose).toBe('Trust B \u00b7 Anna Danam');
  });

  it("order with trust 'X' returns 400 Invalid trust", async () => {
    const res = await post('order', { amount: 500, purpose: 'Anna Danam', trust: 'X' });
    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({ error: 'Invalid trust' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('order with missing trust returns 400 Invalid trust', async () => {
    const res = await post('order', { amount: 500, purpose: 'Anna Danam' });
    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({ error: 'Invalid trust' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("payment-link with trust 'B' prefixes description and notes purpose", async () => {
    const res = await post('payment-link', { amount: 1101, purpose: 'Sponsor a Homam', trust: 'B' });
    expect(res.statusCode).toBe(200);
    const payload = sentPayload();
    expect(payload.description).toBe('Trust B \u00b7 Sponsor a Homam');
    expect(payload.notes.purpose).toBe('Trust B \u00b7 Sponsor a Homam');
  });

  it('payment-link with missing trust returns 400 Invalid trust', async () => {
    const res = await post('payment-link', { amount: 1101, purpose: 'Sponsor a Homam' });
    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({ error: 'Invalid trust' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("subscription with trust 'A' prefixes plan notes purpose", async () => {
    const res = await post('subscription', { amount: 101, interval: 'monthly', trust: 'A' });
    expect(res.statusCode).toBe(200);
    expect(sentPayload().plan.notes.purpose).toBe('Trust A \u00b7 Monthly Seva');
  });

  it('subscription with missing trust returns 400 Invalid trust', async () => {
    const res = await post('subscription', { amount: 101, interval: 'monthly' });
    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({ error: 'Invalid trust' });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
