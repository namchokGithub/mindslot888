import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter, type RouteObject } from 'react-router';
import { AppLayout } from '@/app/layouts/AppLayout';
import type { TemporaryRoutePageProps } from './TemporaryRoutePage';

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
      { index: true, element: tempPage('home') },
      { path: 'lab', element: tempPage('labLobby') },
      { path: 'lab/:modelId', element: tempPage('slotLab') },
      { path: 'behind/:modelId', element: tempPage('behindSlot') },
      { path: 'fairness', element: tempPage('fairness') },
      { path: 'long-term', element: tempPage('longTerm') },
      { path: 'population', element: tempPage('population') },
      { path: 'impact', element: tempPage('impact') },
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
