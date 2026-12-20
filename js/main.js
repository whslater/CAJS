// CAJS navigation. Header appearance is owned by CSS and stays permanently dark.
document.addEventListener('DOMContentLoaded', () => {
    const menuToggle = document.getElementById('menu-toggle');
    const navigation = document.getElementById('site-nav');
    const menuIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';
    const closeIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';

    if (window.lucide) window.lucide.createIcons();
    if (menuToggle && navigation) {
        function setMenu(open, restoreFocus = false) {
            navigation.classList.toggle('is-open', open);
            menuToggle.setAttribute('aria-expanded', String(open));
            menuToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
            menuToggle.innerHTML = open ? closeIcon : menuIcon;
            if (restoreFocus) menuToggle.focus();
        }
        setMenu(false);
        menuToggle.addEventListener('click', () => setMenu(menuToggle.getAttribute('aria-expanded') !== 'true'));
        navigation.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));
        document.addEventListener('keydown', event => {
            if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') setMenu(false, true);
        });
        document.addEventListener('click', event => {
            if (!event.composedPath().includes(document.getElementById('site-header'))) setMenu(false);
        });
        const desktop = window.matchMedia('(min-width: 1001px)');
        desktop.addEventListener('change', () => {
            const focusWasInMenu = navigation.contains(document.activeElement);
            setMenu(false, !desktop.matches && focusWasInMenu);
        });
    }
    // The small portrait preview comes into focus over the first 140px of scroll.
    // Without JavaScript, or with reduced motion, the content remains sharp.
    const introduction = document.getElementById('introduction');
    if (introduction) {
        const portrait = window.matchMedia('(orientation: portrait)');
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
        let framePending = false;
        function updatePreview() {
            const progress = Math.min(1, Math.max(0, window.scrollY) / 140);
            const blur = portrait.matches && !reducedMotion.matches ? 2.5 * (1 - progress) : 0;
            introduction.style.setProperty('--preview-blur', `${blur.toFixed(2)}px`);
            framePending = false;
        }
        function schedulePreview() {
            if (!framePending) {
                framePending = true;
                window.requestAnimationFrame(updatePreview);
            }
        }
        window.addEventListener('scroll', schedulePreview, { passive: true });
        window.addEventListener('resize', schedulePreview);
        window.addEventListener('pageshow', schedulePreview);
        portrait.addEventListener('change', schedulePreview);
        reducedMotion.addEventListener('change', schedulePreview);
        updatePreview();
    }
    const year = document.getElementById('current-year');
    if (year) year.textContent = new Date().getFullYear();
});

