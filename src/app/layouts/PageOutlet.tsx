import { useLayoutEffect, useRef } from 'react';
import { LazyMotion, domAnimation, useAnimationControls } from 'motion/react';
import * as m from 'motion/react-m';
import { Outlet, ScrollRestoration, useLocation } from 'react-router';
import { useReducedMotion } from '@/shared/hooks/useReducedMotion';

const PAGE_FADE_SECONDS = 0.18;

/** Shows the current page. New pages fade in and open at the top. */
export function PageOutlet() {
  const { pathname } = useLocation();
  const reducedMotion = useReducedMotion();
  const pageAnimation = useAnimationControls();
  const shownPathRef = useRef(pathname);

  // Fades the page without a key on the wrapper, because a key would reset the state of the page
  // when only a route parameter changes.
  useLayoutEffect(() => {
    if (shownPathRef.current === pathname) return;
    shownPathRef.current = pathname;
    if (reducedMotion) {
      pageAnimation.set({ opacity: 1 });
      return;
    }
    pageAnimation.set({ opacity: 0 });
    void pageAnimation.start({ opacity: 1, transition: { duration: PAGE_FADE_SECONDS } });
  }, [pathname, reducedMotion, pageAnimation]);

  return (
    <LazyMotion features={domAnimation} strict>
      <ScrollRestoration />
      <m.div animate={pageAnimation}>
        <Outlet />
      </m.div>
    </LazyMotion>
  );
}
