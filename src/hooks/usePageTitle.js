import { useEffect } from 'react';

export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | KitchenCraft` : 'KitchenCraft';
    return () => { document.title = 'KitchenCraft'; };
  }, [title]);
}
