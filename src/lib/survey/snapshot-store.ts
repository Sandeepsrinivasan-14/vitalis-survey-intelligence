import { randomUUID } from 'node:crypto';
import { open, rename, rm, writeFile } from 'node:fs/promises';
import { isAbsolute } from 'node:path';
import { snapshotLimit, parseSnapshot } from './snapshot';
import type { SurveyDataset } from './types';

export function snapshotPath() {
  const path = process.env.SURVEY_SNAPSHOT_PATH;
  return path && isAbsolute(path) ? path : null;
}

export async function readSnapshot(path: string) {
  const file = await open(path, 'r');
  try {
    const info = await file.stat();
    if (!info.isFile() || info.size > snapshotLimit) throw new Error('Invalid stored survey');
    return parseSnapshot(await file.readFile('utf8'));
  } finally {
    await file.close();
  }
}

export async function writeSnapshot(path: string, data: SurveyDataset) {
  const temporary = `${path}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporary, JSON.stringify(data), { mode: 0o600, flag: 'wx' });
    await rename(temporary, path);
  } finally {
    await rm(temporary, { force: true });
  }
}
