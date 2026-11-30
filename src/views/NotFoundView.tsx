import { useAuth } from '@/auth/AuthProvider';
import { useT } from '@/i18n/useT';
import { dashboardHome } from '@/lib/access';
import { Link } from '@/lib/nav';

/** Any address that is no page of the app. */
export function NotFoundView() {
  const { t } = useT();
  const auth = useAuth();
  return (
    <div className="space-y-6">
      <p className="text-foreground text-xl font-medium tracking-tight">{t('notFound.intro')}</p>
      <Link href={dashboardHome(auth)} className="text-sm underline underline-offset-4">
        {t('notFound.back')}
      </Link>
    </div>
  );
}
