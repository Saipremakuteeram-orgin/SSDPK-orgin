import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const { sbState } = vi.hoisted(() => ({ sbState: { client: null } }));
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => sbState.client,
}));

import handler from '../api/donors/export.js';
import ExcelJS from 'exceljs';

function makeSb(opts = {}) {
  const state = {
    list: opts.list || { data: [], error: null }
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
      const entry = { table, select: null, filters: [], orders: [] };
      log.push(entry);
      const q = {
        select(cols) { entry.select = cols; return q; },
        eq(col, val) { entry.filters.push([col, val]); return q; },
        order(col, o) { entry.orders.push([col, o]); return q; },
        then(onFulfilled, onRejected) {
          return Promise.resolve(state.list).then(onFulfilled, onRejected);
        }
      };
      return q;
    },
    _log: log
  };
}

function makeReq({ method = 'GET', url = '/api/donors/export?trust=A', headers = {} } = {}) {
  const payload = '';
  return {
    method,
    url,
    headers: { ...headers },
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
    end(data) { if (data !== undefined) this.body = data; return this; },
    flushHeaders() {}
  };
}

function norm(v) {
  return v == null ? '' : v;
}

async function loadWorkbook(res) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(res.body);
  return wb;
}

function sheetValues(ws) {
  const rows = [];
  for (let r = 1; r <= ws.rowCount; r++) {
    const row = [];
    for (let c = 1; c <= ws.columnCount; c++) {
      row.push(norm(ws.getRow(r).getCell(c).value));
    }
    rows.push(row);
  }
  return rows;
}

const HEADERS = [
  'ID', 'Trust', 'Donor Name', 'Phone', 'Email', 'Street', 'City', 'State',
  'PIN Code', 'PAN', 'Amount (INR)', 'Donation Date', 'Purpose Mode', 'Remarks',
  '80G Receipt', 'Created By', 'Created At', 'Updated At'
];

const SAMPLE_ROWS = [
  {
    id: 'r1',
    trust: 'A',
    donor_name: 'Alpha Donor',
    phone: '9876543210',
    email: 'alpha@example.com',
    address_street: '1 Temple Street',
    address_city: 'Karur',
    address_state: 'Tamil Nadu',
    address_pincode: '639001',
    pan: 'ABCDE1234F',
    amount: 100.5,
    donation_date: '2026-12-01',
    concern_mode: 'with_concern',
    remarks: 'Diwali seva',
    receipt_80g: true,
    created_by: 'public',
    created_at: '2026-12-01T10:00:00.000Z',
    updated_at: null
  },
  {
    id: 'r2',
    trust: 'A',
    donor_name: 'Beta Donor',
    phone: null,
    email: null,
    address_street: null,
    address_city: null,
    address_state: null,
    address_pincode: null,
    pan: null,
    amount: 200,
    donation_date: '2026-11-15',
    concern_mode: 'without_concern',
    remarks: null,
    receipt_80g: false,
    created_by: 'admin@example.com',
    created_at: '2026-11-15T09:30:00.000Z',
    updated_at: '2026-11-16T08:00:00.000Z'
  }
];

const EXPECTED_R1 = [
  'r1', 'A', 'Alpha Donor', '9876543210', 'alpha@example.com', '1 Temple Street',
  'Karur', 'Tamil Nadu', '639001', 'ABCDE1234F', 100.5, '2026-12-01',
  'With purpose', 'Diwali seva', 'Yes', 'public', '2026-12-01T10:00:00.000Z', ''
];

const EXPECTED_R2 = [
  'r2', 'A', 'Beta Donor', '', '', '', '', '', '', '', 200, '2026-11-15',
  'Without purpose', '', 'No', 'admin@example.com', '2026-11-15T09:30:00.000Z',
  '2026-11-16T08:00:00.000Z'
];

const ADMIN = { authorization: 'Bearer admin-token' };
const XLSX_CONTENT_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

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

describe('GET /api/donors/export (auth and guards)', () => {
  it('requires admin authentication', async () => {
    const req = makeReq();
    const res = makeRes();
    await handler(req, res);

    expect(res.statusCode).toBe(401);
    expect(res.body).toEqual({ error: 'Not authorized' });
  });

  it('requires the trust query parameter', async () => {
    const req = makeReq({ url: '/api/donors/export', headers: ADMIN });
    const res = makeRes();
    await handler(req, res);

    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({ error: 'trust parameter is required (A or B)' });
  });

  it('rejects an invalid trust value', async () => {
    const req = makeReq({ url: '/api/donors/export?trust=C', headers: ADMIN });
    const res = makeRes();
    await handler(req, res);

    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({ error: 'trust must be A or B' });
  });

  it('rejects lowercase trust values', async () => {
    const req = makeReq({ url: '/api/donors/export?trust=a', headers: ADMIN });
    const res = makeRes();
    await handler(req, res);

    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({ error: 'trust must be A or B' });
  });

  it('returns 500 when Supabase is not configured', async () => {
    delete process.env.SUPABASE_URL;
    const req = makeReq({ headers: ADMIN });
    const res = makeRes();
    await handler(req, res);

    expect(res.statusCode).toBe(500);
    expect(res.body).toEqual({ error: 'Server not configured' });
  });

  it('returns 500 when the query fails', async () => {
    sbState.client = makeSb({ list: { data: null, error: { message: 'boom' } } });
    const req = makeReq({ headers: ADMIN });
    const res = makeRes();
    await handler(req, res);

    expect(res.statusCode).toBe(500);
    expect(res.body).toEqual({ error: 'Failed to load entries' });
  });

  it('blocks foreign browser origins', async () => {
    const req = makeReq({ headers: { origin: 'https://evil.example.com' } });
    const res = makeRes();
    await handler(req, res);

    expect(res.statusCode).toBe(403);
    expect(res.body).toEqual({ error: 'Origin not allowed' });
  });

  it('answers OPTIONS with 200', async () => {
    const req = makeReq({ method: 'OPTIONS' });
    const res = makeRes();
    await handler(req, res);

    expect(res.statusCode).toBe(200);
  });

  it('returns 405 for unsupported methods', async () => {
    const req = makeReq({ method: 'POST' });
    const res = makeRes();
    await handler(req, res);

    expect(res.statusCode).toBe(405);
    expect(res.body).toEqual({ error: 'Method not allowed' });
  });
});

describe('export workbook', () => {
  it('returns a TrustA.xlsx workbook as a zip buffer', async () => {
    sbState.client = makeSb({ list: { data: SAMPLE_ROWS, error: null } });
    const req = makeReq({ headers: ADMIN });
    const res = makeRes();
    await handler(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.headers['Content-Type']).toBe(XLSX_CONTENT_TYPE);
    expect(res.headers['Content-Disposition']).toBe('attachment; filename="TrustA.xlsx"');
    expect(Buffer.isBuffer(res.body)).toBe(true);
    expect(res.body.slice(0, 2).toString()).toBe('PK');
  });

  it('writes identical Main and Backup sheets with the header row', async () => {
    sbState.client = makeSb({ list: { data: SAMPLE_ROWS, error: null } });
    const req = makeReq({ headers: ADMIN });
    const res = makeRes();
    await handler(req, res);

    const wb = await loadWorkbook(res);
    expect(wb.worksheets.map((w) => w.name)).toEqual(['Main', 'Backup']);
    const main = sheetValues(wb.getWorksheet('Main'));
    const backup = sheetValues(wb.getWorksheet('Backup'));
    expect(main).toEqual(backup);
    expect(main[0]).toEqual(HEADERS);
    expect(main).toHaveLength(3);
  });

  it('maps row values, labels and nulls into sheet cells', async () => {
    sbState.client = makeSb({ list: { data: SAMPLE_ROWS, error: null } });
    const req = makeReq({ headers: ADMIN });
    const res = makeRes();
    await handler(req, res);

    const wb = await loadWorkbook(res);
    const rows = sheetValues(wb.getWorksheet('Main'));
    expect(rows[1]).toEqual(EXPECTED_R1);
    expect(rows[2]).toEqual(EXPECTED_R2);
    expect(typeof rows[1][10]).toBe('number');
    expect(typeof rows[2][10]).toBe('number');
  });

  it('queries rows filtered and ordered by trust', async () => {
    sbState.client = makeSb({ list: { data: SAMPLE_ROWS, error: null } });
    const req = makeReq({ headers: ADMIN });
    const res = makeRes();
    await handler(req, res);

    expect(res.statusCode).toBe(200);
    const entry = sbState.client._log.find((e) => e.table === 'donor_contributions');
    expect(entry).toBeTruthy();
    expect(entry.select).toBe('*');
    expect(entry.filters).toContainEqual(['trust', 'A']);
    expect(entry.orders).toContainEqual(['donation_date', { ascending: false }]);
    expect(entry.orders).toContainEqual(['created_at', { ascending: false }]);
  });

  it('exports Trust B to TrustB.xlsx', async () => {
    sbState.client = makeSb({ list: { data: [], error: null } });
    const req = makeReq({ url: '/api/donors/export?trust=B', headers: ADMIN });
    const res = makeRes();
    await handler(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.headers['Content-Disposition']).toBe('attachment; filename="TrustB.xlsx"');
    const entry = sbState.client._log.find((e) => e.table === 'donor_contributions');
    expect(entry.filters).toContainEqual(['trust', 'B']);
  });

  it('returns a headers-only workbook when there are no rows', async () => {
    sbState.client = makeSb({ list: { data: [], error: null } });
    const req = makeReq({ headers: ADMIN });
    const res = makeRes();
    await handler(req, res);

    expect(res.statusCode).toBe(200);
    expect(Buffer.isBuffer(res.body)).toBe(true);
    const wb = await loadWorkbook(res);
    expect(wb.worksheets.map((w) => w.name)).toEqual(['Main', 'Backup']);
    const main = sheetValues(wb.getWorksheet('Main'));
    expect(main).toEqual([HEADERS]);
    expect(main[0]).toHaveLength(18);
  });
});
