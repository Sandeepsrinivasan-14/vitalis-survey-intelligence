import { getSession } from '@/lib/auth/session';
import { getSurvey } from './dataset';
import { readSnapshot, snapshotPath } from './snapshot-store';

export async function surveySource(source: string | undefined) {
  if (source !== 'imported') return { dataset: getSurvey(), imported: false } as const;
  if ((await getSession())?.role !== 'state') return null;
  const path = snapshotPath();
  if (!path) return null;
  try {
    return { dataset: await readSnapshot(path), imported: true } as const;
  } catch {
    return null;
  }
}
