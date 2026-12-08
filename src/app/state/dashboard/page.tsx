import Link from 'next/link';
import { RoleDashboard } from '@/components/dashboard/role-dashboard';

export default function Page() {
  return (
    <>
      <Link className="mb-4 inline-block underline" href="/state/survey-import">Import a survey snapshot</Link>
      <RoleDashboard role="state" />
    </>
  );
}
