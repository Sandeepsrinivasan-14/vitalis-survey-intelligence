'use server';

import { notFound, redirect } from 'next/navigation';
import { getSession } from '@/lib/auth/session';
import { parseSnapshot, snapshotLimit } from '@/lib/survey/snapshot';
import { snapshotPath, writeSnapshot } from '@/lib/survey/snapshot-store';

export async function uploadSurvey(formData: FormData) {
  if ((await getSession())?.role !== 'state') notFound();
  const path = snapshotPath();
  if (!path) redirect('/state/survey-import?error=unavailable');
  const file = formData.get('snapshot');
  if (!(file instanceof File) || file.size === 0 || file.size > snapshotLimit) {
    redirect('/state/survey-import?error=invalid');
  }
  let data;
  try {
    data = parseSnapshot(await file.text());
  } catch {
    redirect('/state/survey-import?error=invalid');
  }
  try {
    await writeSnapshot(path, data);
  } catch {
    redirect('/state/survey-import?error=unavailable');
  }
  redirect('/explore?source=imported');
}
