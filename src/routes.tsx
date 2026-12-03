import { lazy, type ComponentType } from 'react';
import { Route, Routes } from 'react-router';
import { MovedTo } from '@/components/MovedTo';
import { RequireDataset } from '@/components/RequireDataset';
import { NEEDS_DATASET } from '@/lib/access';
import { ROUTES } from '@/lib/nav';
import { LandingView } from '@/views/LandingView';

/** One chunk per view module, loaded on first visit (the landing page ships in the main bundle). */
const view = <M,>(load: () => Promise<M>, name: keyof M) =>
  lazy(() => load().then((m) => ({ default: m[name] as ComponentType })));

const CreateView = view(() => import('@/views/SimulationView'), 'CreateView');
const SelectView = view(() => import('@/views/SimulationView'), 'SelectView');
const ActiveView = view(() => import('@/views/BenchmarkView'), 'ActiveView');
const AlgorithmsView = view(() => import('@/views/AlgorithmsView'), 'AlgorithmsView');
const AlgorithmView = view(() => import('@/views/AlgorithmView'), 'AlgorithmView');
const InstancesView = view(() => import('@/views/InstancesView'), 'InstancesView');
const InstanceView = view(() => import('@/views/InstanceView'), 'InstanceView');
const CorrelationView = view(() => import('@/views/InstancesView'), 'CorrelationView');
const QuboView = view(() => import('@/views/QuboView'), 'QuboView');
const CompareView = view(() => import('@/views/CompareView'), 'CompareView');
const DocsView = view(() => import('@/views/DocsView'), 'DocsView');
const SettingsView = view(() => import('@/views/SettingsView'), 'SettingsView');
const NotFoundView = view(() => import('@/views/NotFoundView'), 'NotFoundView');

/** Every page of the app; a new route goes here (and, if it replaces an old path, into the CloudFront 301 map). */
export const PAGES: Record<(typeof ROUTES)[keyof typeof ROUTES], ComponentType> = {
  [ROUTES.home]: LandingView,
  [ROUTES.create]: CreateView,
  [ROUTES.select]: SelectView,
  [ROUTES.active]: ActiveView,
  [ROUTES.algorithms]: AlgorithmsView,
  [ROUTES.algorithm]: AlgorithmView,
  [ROUTES.instances]: InstancesView,
  [ROUTES.instance]: InstanceView,
  [ROUTES.correlation]: CorrelationView,
  [ROUTES.compareAlgorithms]: QuboView,
  [ROUTES.compareEnvironments]: CompareView,
  [ROUTES.docs]: DocsView,
  [ROUTES.settings]: SettingsView,
};

export function AppRoutes() {
  return (
    <Routes>
      {Object.entries(PAGES).map(([path, Page]) => (
        <Route
          key={path}
          path={path}
          element={
            NEEDS_DATASET.has(path) ? (
              <RequireDataset>
                <Page />
              </RequireDataset>
            ) : (
              <Page />
            )
          }
        />
      ))}
      {/* Old addresses inside the app; CloudFront answers them with a 301 first on the live site. */}
      <Route path="/dataset" element={<MovedTo to="active" />} />
      <Route path="/dataset/run" element={<MovedTo to="create" />} />
      <Route path="/dataset/select" element={<MovedTo to="select" />} />
      <Route path="/dataset/active" element={<MovedTo to="active" />} />
      <Route path="/simulation" element={<MovedTo to="create" />} />
      <Route path="*" element={<NotFoundView />} />
    </Routes>
  );
}
