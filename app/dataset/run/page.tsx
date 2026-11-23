import { Suspense } from 'react';
import { CreateView } from '@/views/SimulationView';

// useSearchParams (the watched run's id) needs a Suspense boundary in a statically exported page.
export default function Page() {
  return (
    <Suspense fallback={null}>
      <CreateView />
    </Suspense>
  );
}
