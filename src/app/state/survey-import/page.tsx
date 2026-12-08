import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSession } from '@/lib/auth/session';
import { snapshotPath } from '@/lib/survey/snapshot-store';
import { uploadSurvey } from './upload';

const errors: Record<string, string> = {
  invalid: 'The file is invalid. Use the survey snapshot format and a file under 750 KB.',
  unavailable: 'The survey storage is unavailable. Ask your deployment administrator to check its configuration.',
};

export default async function SurveyImport({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if ((await getSession())?.role !== 'state') notFound();
  const { error } = await searchParams;
  return (
    <section className="glass mx-auto max-w-2xl space-y-4 p-6">
      <h1 className="text-2xl font-semibold">Import a survey snapshot</h1>
      <p>Upload a survey JSON snapshot with de-identified records. Importing replaces the current private snapshot.</p>
      {error && Object.hasOwn(errors, error) ? <p role="alert">{errors[error]}</p> : null}
      {snapshotPath() ? (
        <form action={uploadSurvey} className="space-y-3">
          <label className="block" htmlFor="snapshot">Survey snapshot (JSON, up to 750 KB)</label>
          <input required type="file" name="snapshot" id="snapshot" accept=".json,application/json" />
          <button className="block rounded-md bg-primary px-3 py-2 text-primary-foreground" type="submit">
            Import and replace snapshot
          </button>
        </form>
      ) : (
        <p>Survey storage is unavailable. Ask your deployment administrator to configure it.</p>
      )}
      <Link href="/explore?source=imported" className="inline-block underline">Open imported survey</Link>
    </section>
  );
}
