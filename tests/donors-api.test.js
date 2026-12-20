import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const { sbState } = vi.hoisted(() => ({ sbState: { client: null } }));
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => sbState.client,
}));

import handler from '../api/donors.js';

function makeSb(opts = {}) {
  const state = {
    insert: opts.insert || { data: { id: 'row-1' }, error: null },
    list: opts.list || { data: [], error: null },
    update: opts.update || { data: { id: 'row-1' }, error: null },
    remove: opts.remove || { error: null },
    siteAdmin: opts.siteAdmin || { data: null, error: null }
  };
  const log = [];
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
      const entry = { table, method: null, payload: null, filters: [], orders: [] };
      log.push(entry);
      const q = {
        insert(payload) { entry.method = 'insert'; entry.payload = payload; return q; },
        update(payload) { entry.method = 'update'; entry.payload = payload; return q; },
        delete() { entry.method = 'delete'; return q; },
        select(cols) { entry.select = cols; return q; },
        eq(col, val) { entry.filters.push([col, val]); return q; },
        order(col, o) { entry.orders.push([col, o]); return q; },
        single: async () => (entry.method === 'insert' ? state.insert : state.update),
        maybeSingle: async () => state.siteAdmin,
        then(onFulfilled, onRejected) {
          let result = state.list;
          if (entry.method === 'delete') result = state.remove;
          if (entry.method === 'update') result = state.update;
          return Promise.resolve(result).then(onFulfilled, onRejected);
        }
      };
      return q;
    },
    _log: log
  };
}

function makeReq({ method = 'POST', url = '/api/donors', headers = {}, body } = {}) {
  const payload = body === undefined ? '' : JSON.stringify(body);
  return {
    method,
    url,
    headers: { 'content-type': 'application/json', ...headers },
    socket: { remoteAddress: '10.0.0.1' },
    on(event, cb) {
      if (event === 'data' && payload) setImmediate(() => cb(Buffer.from(payload)));
      if (event === 'end') setImmediate(() => cb());
      if (event === 'error') { /* never fires in tests */ }
    }
  };
}

function makeRes() {
  return {
    headers: {},
    statusCode: null,
    body: null,
    setHeader(k, v) { this.headers[k] = v; },
    status(code) { this.statusCode = code; return this; },
    json(obj) { this.body = obj; return this; },
    end() { return this; },
    flushHeaders() {}
  };
}

const VALID_BODY = {
  trust: 'A',
  donor_name: 'Test Donor',
  amount: 2500,
  donation_date: '2026-12-15',
  concern_mode: 'with_concern',
  phone: '9876543210',
  email: 'donor@example.com',
  address_street: '1 Temple Street',
  address_city: 'Karur',
  address_state: 'Tamil Nadu',
  address_pincode: '639001',
  pan: 'ABCDE1234F',
  remarks: 'Diwali seva',
  receipt_80g: true
};

const savedEnv = {};
['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'ADMIN_EMAILS', 'VERCEL_ENV'].forEach((k) => {
  savedEnv[k] = process.env[k];
});

beforeEach(() => {
  process.env.SUPABASE_URL = 'https://test.supabase.co';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-key';
  process.env.ADMIN_EMAILS = 'admin@example.com';
  delete process.env.VERCEL_ENV;
  sbState.client = makeSb();
});

afterEach(() => {
  Object.keys(savedEnv).forEach((k) => {
    if (savedEnv[k] === undefined) delete process.env[k];
    else process.env[k] = savedEnv[k];
  });
});

describe('POST /api/donors (public create)', () => {
  it('creates a public donation and returns 201 with the id', async () => {
    sbState.client = makeSb({ insert: { data: { id: 'row-1' }, error: null } });
    const req = makeReq({ body: VALID_BODY });
    const res = makeRes();
    await handler(req, res);

    expect(res.statusCode).toBe(201);
    expect(res.body).toEqual({ id: 'row-1' });
    const entry = sbState.client._log.find((e) => e.method === 'insert');
    expect(entry).toBeTruthy();
    expect(entry.table).toBe('donor_contributions');
    expect(entry.payload.trust).toBe('A');
    expect(entry.payload.donor_name).toBe('Test Donor');
    expect(entry.payload.amount).toBe(2500);
    expect(entry.payload.pan).toBe('ABCDE1234F');
    expect(entry.payload.receipt_80g).toBe(true);
    expect(entry.payload.created_by).toBe('public');
  });

  it('records the admin email as created_by for authenticated creates', async () => {
    const req = makeReq({
      body: VALID_BODY,
      headers: { authorization: 'Bearer admin-token' }
    });
    const res = makeRes();
    await handler(req, res);

    expect(res.statusCode).toBe(201);
    const entry = sbState.client._log.find((e) => e.method === 'insert');
    expect(entry.payload.created_by).toBe('admin@example.com');
  });

  it('rejects an invalid payload with 400 and an error list', async () => {
    const req = makeReq({ body: { trust: 'C', amount: -5 } });
    const res = makeRes();
    await handler(req, res);

    expect(res.statusCode).toBe(400);
    expect(Array.isArray(res.body.errors)).toBe(true);
    expect(res.body.errors.length).toBeGreaterThanOrEqual(3);
    expect(sbState.client._log.some((e) => e.method === 'insert')).toBe(false);
  });

  it('rate-limits repeated creates from the same IP', async () => {
    let last;
    for (let i = 0; i < 11; i++) {
      const req = makeReq({
        body: VALID_BODY,
        headers: { 'x-forwarded-for': '203.0.113.9' }
      });
      const res = makeRes();
      await handler(req, res);
      last = res;
    }
    expect(last.statusCode).toBe(429);
    expect(last.headers['Retry-After']).toBe('60');
  });

  it('blocks foreign browser origins', async () => {
    const req = makeReq({
      body: VALID_BODY,
      headers: { origin: 'https://evil.example.com' }
    });
    const res = makeRes();
    await handler(req, res);

    expect(res.statusCode).toBe(403);
    expect(res.body).toEqual({ error: 'Origin not allowed' });
  });

  it('returns 500 when Supabase is not configured', async () => {
    delete process.env.SUPABASE_URL;
    const req = makeReq({ body: VALID_BODY });
    const res = makeRes();
    await handler(req, res);

    expect(res.statusCode).toBe(500);
    expect(res.body).toEqual({ error: 'Server not configured' });
  });
});

describe('GET /api/donors (admin list)', () => {
  it('requires admin authentication', async () => {
    const req = makeReq({ method: 'GET' });
    const res = makeRes();
    await handler(req, res);

    expect(res.statusCode).toBe(401);
    expect(res.body).toEqual({ error: 'Not authorized' });
  });

  it('returns rows ordered by donation_date for an admin', async () => {
    const rows = [
      { id: 'r1', trust: 'A', donor_name: 'Alpha', amount: 100, donation_date: '2026-12-01' },
      { id: 'r2', trust: 'B', donor_name: 'Beta', amount: 200, donation_date: '2026-11-15' }
    ];
    sbState.client = makeSb({ list: { data: rows, error: null } });
    const req = makeReq({
      method: 'GET',
      headers: { authorization: 'Bearer admin-token' }
    });
    const res = makeRes();
    await handler(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.rows).toEqual(rows);
    const entry = sbState.client._log.find((e) => e.table === 'donor_contributions');
    expect(entry.orders[0]).toEqual(['donation_date', { ascending: false }]);
  });

  it('applies an optional trust filter', async () => {
    sbState.client = makeSb({ list: { data: [], error: null } });
    const req = makeReq({
      method: 'GET',
      url: '/api/donors?trust=B',
      headers: { authorization: 'Bearer admin-token' }
    });
    const res = makeRes();
    await handler(req, res);

    expect(res.statusCode).toBe(200);
    const entry = sbState.client._log.find((e) => e.table === 'donor_contributions');
    expect(entry.filters).toContainEqual(['trust', 'B']);
  });

  it('returns 500 when the list query fails', async () => {
    sbState.client = makeSb({ list: { data: null, error: { message: 'boom' } } });
    const req = makeReq({
      method: 'GET',
      headers: { authorization: 'Bearer admin-token' }
    });
    const res = makeRes();
    await handler(req, res);

    expect(res.statusCode).toBe(500);
  });
});

describe('PATCH /api/donors (admin update)', () => {
  it('requires admin authentication', async () => {
    const req = makeReq({ method: 'PATCH', body: { id: 'r1', amount: 999 } });
    const res = makeRes();
    await handler(req, res);

    expect(res.statusCode).toBe(401);
  });

  it('validates the patch and rejects bad values with 400', async () => {
    const req = makeReq({
      method: 'PATCH',
      body: { id: 'r1', amount: -5 },
      headers: { authorization: 'Bearer admin-token' }
    });
    const res = makeRes();
    await handler(req, res);

    expect(res.statusCode).toBe(400);
    expect(res.body.errors).toContain('amount must be greater than 0');
  });

  it('updates the row and stamps updated_at', async () => {
    sbState.client = makeSb({ update: { data: { id: 'r1' }, error: null } });
    const req = makeReq({
      method: 'PATCH',
      body: { id: 'r1', amount: 7500.5 },
      headers: { authorization: 'Bearer admin-token' }
    });
    const res = makeRes();
    await handler(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ ok: true, id: 'r1' });
    const entry = sbState.client._log.find((e) => e.method === 'update');
    expect(entry.payload.amount).toBe(7500.5);
    expect(typeof entry.payload.updated_at).toBe('string');
    expect(entry.filters).toContainEqual(['id', 'r1']);
  });

  it('clears optional fields with null', async () => {
    sbState.client = makeSb({ update: { data: { id: 'r1' }, error: null } });
    const req = makeReq({
      method: 'PATCH',
      body: { id: 'r1', pan: null, remarks: '' },
      headers: { authorization: 'Bearer admin-token' }
    });
    const res = makeRes();
    await handler(req, res);

    expect(res.statusCode).toBe(200);
    const entry = sbState.client._log.find((e) => e.method === 'update');
    expect(entry.payload.pan).toBeNull();
    expect(entry.payload.remarks).toBeNull();
  });

  it('returns 404 when the row does not exist', async () => {
    sbState.client = makeSb({
      update: { data: null, error: { code: 'PGRST116', message: 'no rows' } }
    });
    const req = makeReq({
      method: 'PATCH',
      body: { id: 'missing', amount: 100 },
      headers: { authorization: 'Bearer admin-token' }
    });
    const res = makeRes();
    await handler(req, res);

    expect(res.statusCode).toBe(404);
  });

  it('requires an id', async () => {
    const req = makeReq({
      method: 'PATCH',
      body: { amount: 100 },
      headers: { authorization: 'Bearer admin-token' }
    });
    const res = makeRes();
    await handler(req, res);

    expect(res.statusCode).toBe(400);
    expect(res.body.errors).toContain('id is required');
  });
});

describe('DELETE /api/donors (admin remove)', () => {
  it('requires admin authentication', async () => {
    const req = makeReq({ method: 'DELETE', body: { id: 'r1' } });
    const res = makeRes();
    await handler(req, res);

    expect(res.statusCode).toBe(401);
  });

  it('requires an id', async () => {
    const req = makeReq({
      method: 'DELETE',
      body: {},
      headers: { authorization: 'Bearer admin-token' }
    });
    const res = makeRes();
    await handler(req, res);

    expect(res.statusCode).toBe(400);
    expect(res.body.errors).toContain('id is required');
  });

  it('deletes the row', async () => {
    sbState.client = makeSb({ remove: { error: null } });
    const req = makeReq({
      method: 'DELETE',
      body: { id: 'r1' },
      headers: { authorization: 'Bearer admin-token' }
    });
    const res = makeRes();
    await handler(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ ok: true });
    const entry = sbState.client._log.find((e) => e.method === 'delete');
    expect(entry.filters).toContainEqual(['id', 'r1']);
  });

  it('returns 500 when the delete query fails', async () => {
    sbState.client = makeSb({ remove: { error: { message: 'boom' } } });
    const req = makeReq({
      method: 'DELETE',
      body: { id: 'r1' },
      headers: { authorization: 'Bearer admin-token' }
    });
    const res = makeRes();
    await handler(req, res);

    expect(res.statusCode).toBe(500);
  });
});

describe('method handling', () => {
  it('returns 405 for unsupported methods', async () => {
    const req = makeReq({ method: 'PUT' });
    const res = makeRes();
    await handler(req, res);

    expect(res.statusCode).toBe(405);
  });

  it('answers OPTIONS with 200', async () => {
    const req = makeReq({ method: 'OPTIONS' });
    const res = makeRes();
    await handler(req, res);

    expect(res.statusCode).toBe(200);
  });
});
