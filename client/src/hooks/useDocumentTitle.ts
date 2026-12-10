import { useEffect } from 'react';

/** Set the browser tab title while this component is mounted, then restore the previous one. */
export function useDocumentTitle(title: string) {
  useEffect(() => {
    const previous = document.title;
    document.title = title;
    return () => {
      document.title = previous;
    };
  }, [title]);
}
