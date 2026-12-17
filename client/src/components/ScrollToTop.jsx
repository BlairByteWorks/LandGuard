import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Resets viewport scroll coordinates to the top whenever the active route changes.
 */
function ScrollToTop() {
    const { pathname } = useLocation();

    useEffect(() => {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        document.documentElement.scrollTop = 0;
        document.body.scrollTop = 0;
    }, [pathname]);

    return null;
}

export default ScrollToTop;
