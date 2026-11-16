import { Suspense } from 'react';
import { InstanceView } from '@/views/InstanceView';

// useSearchParams needs a Suspense boundary in a statically exported page.
export default function Page() {
  return (
    <Suspense fallback={null}>
      <InstanceView />
    </Suspense>
  );
}
