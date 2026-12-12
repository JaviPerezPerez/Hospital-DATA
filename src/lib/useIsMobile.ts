import { useEffect, useState } from 'react';

const QUERY = '(max-width: 767px)';

/** true por debajo de 768 px (móvil): activa bottom sheets y controles táctiles. */
export function useIsMobile() {
  const [m, setM] = useState(() => window.matchMedia(QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia(QUERY);
    const h = () => setM(mq.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);
  return m;
}
