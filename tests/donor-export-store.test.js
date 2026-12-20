import { describe, it, expect, vi } from 'vitest';
import { buildTrustExport } from '../api/donors/_export-store.cjs';

function makeSb(rows = []) {
  return {
    from() {
      return {
        select() { return this; },
        eq() { return this; },
        order() { return this; },
        then(onFulfilled, onRejected) {
          return Promise.resolve({ data: rows, error: null }).then(onFulfilled, onRejected);
        }
      };
    },
    storage: {
      from(bucket) {
        return {
          upload: vi.fn(async (path, body, opts) => ({ data: { path, bucket, opts, size: body.length }, error: null }))
        };
      }
    }
  };
}

describe('donor export store', () => {
  it('skips when storage is disabled (option 1 free-forever)', async () => {
    delete process.env.DONOR_EXPORT_STORAGE_ENABLED;
    const sb = makeSb([{ id: '1', trust: 'A', donor_name: 'Ravi', amount: 100, donation_date: '2026-05-10', concern_mode: 'with_concern', receipt_80g: true }]);
    const result = await buildTrustExport(sb, 'A');
    expect(result.ok).toBe(false);
    expect(result.skipped).toBe(true);
    expect(result.reason).toBe('storage-disabled');
  });

  it('builds and uploads trust workbook when explicitly enabled', async () => {
    process.env.DONOR_EXPORT_STORAGE_ENABLED = 'true';
    const sb = makeSb([{ id: '1', trust: 'A', donor_name: 'Ravi', amount: 100, donation_date: '2026-05-10', concern_mode: 'with_concern', receipt_80g: true }]);
    const result = await buildTrustExport(sb, 'A');
    expect(result.ok).toBe(true);
    expect(result.path).toBe('TrustA.xlsx');
    delete process.env.DONOR_EXPORT_STORAGE_ENABLED;
  });
});
