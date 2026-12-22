import { useEffect, useState } from 'react';

const QUERY = '(max-width: 767px)';

export const useIsMobile = (): boolean => {
    const [isMobile, setIsMobile] = useState(() => (
        typeof window !== 'undefined' ? window.matchMedia(QUERY).matches : false
    ));

    useEffect(() => {
        const media = window.matchMedia(QUERY);
        const onChange = (): void => setIsMobile(media.matches);
        onChange();
        media.addEventListener('change', onChange);
        return (): void => media.removeEventListener('change', onChange);
    }, []);

    return isMobile;
};
