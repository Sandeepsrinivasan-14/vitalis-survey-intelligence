import { clientKey, getExportRateLimiter } from '@/lib/rate-limit';
import { recordsToCsv } from '@/lib/survey/csv';
import { surveySource } from '@/lib/survey/source';
import { loadView } from '@/lib/survey/view';

/** Downloads the records matching the current filters. `?set=raw` includes duplicates and flagged rows. */
export async function GET(request: Request) {
  const limit = getExportRateLimiter().check(clientKey(request.headers));
  if (!limit.ok) {
    return new Response('Too many downloads. Please wait a moment and try again.', {
      status: 429,
      headers: { 'Retry-After': String(Math.ceil(limit.retryAfterMs / 1000)), 'Cache-Control': 'no-store' },
    });
  }
  const url = new URL(request.url);
  const params: Record<string, string> = Object.create(null);
  url.searchParams.forEach((value, key) => {
    if (Object.hasOwn(params, key)) return;
    params[key] = value;
  });
  const source = await surveySource(url.searchParams.get('source') ?? undefined);
  if (!source) return new Response('Survey unavailable', { status: 404, headers: { 'Cache-Control': 'private, no-store' } });
  const view = loadView(params, source.dataset, source.imported);
  const rows = params.set === 'raw' ? view.raw : view.clean;
  return new Response(recordsToCsv(rows), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="vitalis-survey-${view.dataset.asOf}.csv"`,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
