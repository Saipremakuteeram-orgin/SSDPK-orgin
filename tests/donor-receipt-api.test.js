import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Readable } from 'stream';

const { sbState } = vi.hoisted(() => ({ sbState: { client: null } }));

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => sbState.client
}));

vi.mock('../api/donors/_receipt.cjs', () => ({
  sendDonationReceipt: vi.fn(async () => ({ ok: true, id: 'mail1' }))
}));

import handler from '../api/donors.js';
import { sendDonationReceipt } from '../api/donors/_receipt.cjs';

function makeRes() {
  return {
    statusCode: 0,
    headers: {},
    body: null,
    setHeader(k, v) { this.headers[k] = v; },
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; return this; },
    end() { return this; }
  };
}

function makeSb() {
  return {
    auth: {
      getUser: vi.fn(async (token) => {
        if (token === 'admin-token') {
          return { data: { user: { id: 'u-admin', email: 'admin@example.com' } }, error: null };
        }
        return { data: null, error: { message: 'invalid token' } };
      })
    },
    from(table) {
      return {
        select() { return this; },
        eq() {
          if (table === 'site_admins') {
            return { maybeSingle: async () => ({ data: { user_id: 'u-admin' }, error: null }) };
          }
          return this;
        },
        single: async () => ({ data: { id: 'd1', email: 'r@example.com', trust: 'A', receipt_no: null }, error: null })
      };
    }
  };
}

describe('POST /api/donors?action=receipt', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.SUPABASE_URL = 'https://example.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-role-key';
    sbState.client = makeSb();
  });

  it('sends receipt for donor row', async () => {
    const body = JSON.stringify({ id: 'd1' });
    const req = new Readable({ read() { this.push(body); this.push(null); } });
    req.method = 'POST';
    req.url = '/api/donors?action=receipt';
    req.headers = {
      origin: 'https://sathyasaipremakuterram.org',
      authorization: 'Bearer admin-token',
      'content-type': 'application/json'
    };
    const res = makeRes();
    await handler(req, res);
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ ok: true, id: 'mail1' });
    expect(sendDonationReceipt).toHaveBeenCalled();
  });
});
