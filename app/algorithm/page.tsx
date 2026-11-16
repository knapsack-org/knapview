import { Suspense } from 'react';
import { AlgorithmView } from '@/views/AlgorithmView';

// useSearchParams needs a Suspense boundary in a statically exported page.
export default function Page() {
  return (
    <Suspense fallback={null}>
      <AlgorithmView />
    </Suspense>
  );
}
