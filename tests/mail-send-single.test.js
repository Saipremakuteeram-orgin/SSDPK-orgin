import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { sendSingle } from '../api/_mail.js';

describe('sendSingle', () => {
  const origEnv = { ...process.env };
  beforeEach(() => {
    process.env.RESEND_API_KEY = 're_test';
    process.env.RESEND_FROM_NAME = 'Trust';
    process.env.RESEND_FROM_EMAIL = 'noreply@example.com';
    global.fetch = vi.fn();
  });
  afterEach(() => {
    process.env = { ...origEnv };
    vi.restoreAllMocks();
  });

  it('posts one email to /emails with attachment', async () => {
    global.fetch.mockResolvedValue({ ok: true, status: 200, json: async () => ({ id: 'msg_1' }) });
    const res = await sendSingle({
      to: 'a@example.com',
      subject: 'Hello',
      text: 'hi',
      html: '<p>hi</p>',
      attachments: [{ filename: 'r.pdf', content: Buffer.from('pdf').toString('base64') }]
    });
    expect(res.ok).toBe(true);
    expect(global.fetch).toHaveBeenCalledOnce();
    const [url, opts] = global.fetch.mock.calls[0];
    expect(url).toBe('https://api.resend.com/emails');
    const body = JSON.parse(opts.body);
    expect(body.to).toBe('a@example.com');
    expect(body.attachments[0].filename).toBe('r.pdf');
    expect(body.attachments[0].content).toBe(Buffer.from('pdf').toString('base64'));
  });

  it('returns error when RESEND_API_KEY missing', async () => {
    delete process.env.RESEND_API_KEY;
    const res = await sendSingle({ to: 'a@example.com', subject: 's', text: 't' });
    expect(res.ok).toBe(false);
  });
});
