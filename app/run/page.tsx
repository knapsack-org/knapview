import { Suspense } from 'react';
import { RunView } from '@/views/RunView';

// useSearchParams needs a Suspense boundary in a statically exported page.
export default function Page() {
  return (
    <Suspense fallback={null}>
      <RunView />
    </Suspense>
  );
}
