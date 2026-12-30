import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter, type RouteObject } from 'react-router';
import { AppLayout } from '@/app/layouts/AppLayout';
import type { TemporaryRoutePageProps } from './TemporaryRoutePage';

const HomePage = lazy(() => import('@/features/home/HomePage'));
const LobbyPage = lazy(() => import('@/features/home/LobbyPage'));
const SimulationLabPage = lazy(() => import('@/features/simulation-lab/SimulationLabPage'));
const BehindTheGamePage = lazy(() => import('@/features/behind-the-game/BehindTheGamePage'));
const FairnessLabPage = lazy(() => import('@/features/fairness-lab/FairnessLabPage'));
const LongTermPage = lazy(() => import('@/features/long-term-simulation/LongTermPage'));
const PopulationPage = lazy(() => import('@/features/population-simulation/PopulationPage'));
const ImpactPage = lazy(() => import('@/features/financial-impact/ImpactPage'));
const TemporaryRoutePage = lazy(() => import('./TemporaryRoutePage'));
const NotFoundPage = lazy(() => import('./NotFoundPage'));

function RouteLoading() {
  return (
    <div className="flex min-h-[200px] items-center justify-center text-sm text-ms-muted">
      ...
    </div>
  );
}

function withSuspense(node: ReactNode) {
  return <Suspense fallback={<RouteLoading />}>{node}</Suspense>;
}

function tempPage(titleKey: TemporaryRoutePageProps['titleKey']) {
  return withSuspense(<TemporaryRoutePage titleKey={titleKey} />);
}

export const appRoutes: RouteObject[] = [
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: withSuspense(<HomePage />) },
      { path: 'lab', element: withSuspense(<LobbyPage />) },
      { path: 'lab/:modelId', element: withSuspense(<SimulationLabPage />) },
      { path: 'behind/:modelId', element: withSuspense(<BehindTheGamePage />) },
      { path: 'fairness', element: withSuspense(<FairnessLabPage />) },
      { path: 'long-term', element: withSuspense(<LongTermPage />) },
      { path: 'population', element: withSuspense(<PopulationPage />) },
      { path: 'impact', element: withSuspense(<ImpactPage />) },
      { path: 'psychology', element: tempPage('psychology') },
      { path: 'psychology/:topicId', element: tempPage('psychology') },
      { path: 'knowledge', element: tempPage('knowledge') },
      { path: 'knowledge/:slug', element: tempPage('knowledge') },
      { path: 'history', element: tempPage('history') },
      { path: 'history/:id', element: tempPage('report') },
      { path: 'settings', element: tempPage('settings') },
      { path: '*', element: withSuspense(<NotFoundPage />) },
    ],
  },
];

export function createAppRouter() {
  return createBrowserRouter(appRoutes, {
    basename: import.meta.env.BASE_URL,
  });
}
