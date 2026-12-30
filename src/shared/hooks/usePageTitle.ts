import { useEffect } from 'react';
import { formatPageTitle } from '@/shared/utils/page-title';

/** Pass null when a child component sets the title. */
export function usePageTitle(title: string | null) {
  useEffect(() => {
    if (title !== null) {
      document.title = formatPageTitle(title);
    }
  }, [title]);
}
