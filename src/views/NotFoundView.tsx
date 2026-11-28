import { useT } from '@/i18n/useT';
import { Link, ROUTES } from '@/lib/nav';

/** Any address that is no page of the app. */
export function NotFoundView() {
  const { t } = useT();
  return (
    <div className="space-y-6">
      <p className="text-foreground text-xl font-medium tracking-tight">{t('notFound.intro')}</p>
      <Link href={ROUTES.active} className="text-sm underline underline-offset-4">
        {t('notFound.back')}
      </Link>
    </div>
  );
}
