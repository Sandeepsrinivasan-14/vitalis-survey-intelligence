// @vitest-environment node
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import template from '../../../../docs/survey-snapshot.example.json';
import { GET } from '@/app/explore/export/route';
import { getSession } from '@/lib/auth/session';
import { parseSnapshot } from '../snapshot';
import { readSnapshot, writeSnapshot } from '../snapshot-store';

vi.mock('@/lib/auth/session', () => ({ getSession: vi.fn() }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

describe('imported survey snapshots', () => {
  it('rejects unknown facilities and direct identifier fields', () => {
    const input = structuredClone(template);
    input.records[0].facilityCode = 'unknown';
    expect(() => parseSnapshot(JSON.stringify(input))).toThrow(/facility|collector/);
    input.records[0] = { ...template.records[0], ...{ name: 'An identifier' } };
    expect(() => parseSnapshot(JSON.stringify(input))).toThrow(/name/);
  });

  it('persists snapshots and only exports them to the state role', async () => {
    const temp = await mkdtemp(join(tmpdir(), 'vitalis-import-'));
    try {
      const path = join(temp, 'private.json');
      vi.stubEnv('SURVEY_SNAPSHOT_PATH', path);
      const snapshot = parseSnapshot(JSON.stringify(template));
      await writeSnapshot(path, snapshot);
      expect(await readSnapshot(path)).toEqual(snapshot);
      expect(JSON.parse(await readFile(path, 'utf8'))).toEqual(snapshot);

      const request = () => new Request('http://localhost/explore/export?source=imported');
      vi.mocked(getSession).mockResolvedValue(null);
      expect((await GET(request())).status).toBe(404);
      vi.mocked(getSession).mockResolvedValue({ role: 'admin', email: 'it@example.test' });
      expect((await GET(request())).status).toBe(404);
      vi.mocked(getSession).mockResolvedValue({ role: 'state', email: 'state@example.test' });
      const response = await GET(request());
      expect(response.status).toBe(200);
      expect(response.headers.get('Cache-Control')).toContain('no-store');
      expect(await response.text()).toContain('R001,Example State,Example District');
      expect(await (await GET(new Request('http://localhost/explore/export'))).text()).not.toContain('Example State');
    } finally {
      await rm(temp, { force: true, recursive: true });
    }
  });
});
