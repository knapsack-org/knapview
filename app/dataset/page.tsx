import { MovedTo } from '@/components/MovedTo';

/** The Dataset group has no page of its own: its old address opens the active dataset. */
export default function Page() {
  return <MovedTo to="active" />;
}
