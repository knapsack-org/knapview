import { PageTitle } from '@/components/bits';
import { useT } from '@/i18n/useT';
import { Link, ROUTES } from '@/lib/nav';

/** Any address that is no page of the app. */
export function NotFoundView() {
  const { t } = useT();
  return (
    <div className="space-y-6">
      <PageTitle intro={t('notFound.intro')} />
      <Link href={ROUTES.active} className="text-sm underline underline-offset-4">
        {t('notFound.back')}
      </Link>
    </div>
  );
}
