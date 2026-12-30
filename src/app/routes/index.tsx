import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter, type RouteObject } from 'react-router';
import { CasinoLayout } from '@/app/layouts/CasinoLayout';
import { LabLayout } from '@/app/layouts/LabLayout';

const CasinoHomePage = lazy(() => import('@/features/casino/CasinoHomePage'));
const GamePage = lazy(() => import('@/features/casino/GamePage'));
const PromotionsPage = lazy(() => import('@/features/casino/PromotionsPage'));
const BetsPage = lazy(() => import('@/features/casino/BetsPage'));
const LabHomePage = lazy(() => import('@/features/lab-home/LabHomePage'));
const SimulationLabPage = lazy(() => import('@/features/simulation-lab/SimulationLabPage'));
const BehindTheGamePage = lazy(() => import('@/features/behind-the-game/BehindTheGamePage'));
const FairnessLabPage = lazy(() => import('@/features/fairness-lab/FairnessLabPage'));
const LongTermPage = lazy(() => import('@/features/long-term-simulation/LongTermPage'));
const PopulationPage = lazy(() => import('@/features/population-simulation/PopulationPage'));
const ImpactPage = lazy(() => import('@/features/financial-impact/ImpactPage'));
const PsychologyIndexPage = lazy(() => import('@/features/psychology-lab/PsychologyIndexPage'));
const PsychologyTopicPage = lazy(() => import('@/features/psychology-lab/PsychologyTopicPage'));
const KnowledgeIndexPage = lazy(() => import('@/features/knowledge-center/KnowledgeIndexPage'));
const KnowledgeArticlePage = lazy(() => import('@/features/knowledge-center/KnowledgeArticlePage'));
const HistoryPage = lazy(() => import('@/features/experiment-history/HistoryPage'));
const ReportPage = lazy(() => import('@/features/experiment-report/ReportPage'));
const SettingsPage = lazy(() => import('@/features/settings/SettingsPage'));
const NotFoundPage = lazy(() => import('./NotFoundPage'));

function RouteLoading() {
  return (
    <div className="flex min-h-[200px] items-center justify-center text-sm text-ms-muted">...</div>
  );
}

function withSuspense(node: ReactNode) {
  return <Suspense fallback={<RouteLoading />}>{node}</Suspense>;
}

export const appRoutes: RouteObject[] = [
  {
    path: '/lab',
    element: <LabLayout />,
    children: [
      { index: true, element: withSuspense(<LabHomePage />) },
      { path: 'behind/:modelId', element: withSuspense(<BehindTheGamePage />) },
      { path: 'fairness', element: withSuspense(<FairnessLabPage />) },
      { path: 'long-term', element: withSuspense(<LongTermPage />) },
      { path: 'population', element: withSuspense(<PopulationPage />) },
      { path: 'impact', element: withSuspense(<ImpactPage />) },
      { path: 'psychology', element: withSuspense(<PsychologyIndexPage />) },
      { path: 'psychology/:topicId', element: withSuspense(<PsychologyTopicPage />) },
      { path: 'knowledge', element: withSuspense(<KnowledgeIndexPage />) },
      { path: 'knowledge/:slug', element: withSuspense(<KnowledgeArticlePage />) },
      { path: 'history', element: withSuspense(<HistoryPage />) },
      { path: 'history/:id', element: withSuspense(<ReportPage />) },
      { path: 'settings', element: withSuspense(<SettingsPage />) },
      { path: ':modelId', element: withSuspense(<SimulationLabPage />) },
      { path: '*', element: withSuspense(<NotFoundPage />) },
    ],
  },
  {
    path: '/',
    element: <CasinoLayout />,
    children: [
      { index: true, element: withSuspense(<CasinoHomePage />) },
      { path: 'slot', element: withSuspense(<CasinoHomePage category="slot" />) },
      { path: 'slot/:gameId', element: withSuspense(<GamePage kind="slot" />) },
      { path: 'lottery', element: withSuspense(<CasinoHomePage category="lottery" />) },
      { path: 'lottery/:gameId', element: withSuspense(<GamePage kind="lottery" />) },
      { path: 'promotions', element: withSuspense(<PromotionsPage />) },
      { path: 'bets', element: withSuspense(<BetsPage />) },
      { path: '*', element: withSuspense(<NotFoundPage />) },
    ],
  },
];

export function createAppRouter() {
  return createBrowserRouter(appRoutes, {
    basename: import.meta.env.BASE_URL,
  });
}
