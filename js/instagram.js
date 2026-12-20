// Public media snapshot only. Account credentials never reach the browser.
(() => {
    const dataUrl = new URL('../data/instagram.json', document.currentScript.src);
    const gallery = document.getElementById('project-gallery');
    const feed = document.getElementById('instagram-feed');
    const updates = document.getElementById('instagram-updates');
    const fallback = document.getElementById('projects-fallback');
    if (!gallery || !feed || !updates || !fallback) return;

    function postUrl(value) {
        try {
            const url = new URL(value);
            if (url.protocol === 'https:' && ['instagram.com', 'www.instagram.com'].includes(url.hostname)
                && /^\/(p|reel|tv)\/[A-Za-z0-9_-]+\/?$/.test(url.pathname)) {
                url.search = '';
                url.hash = '';
                return url.href;
            }
        } catch { /* Leave the profile link visible for invalid feed entries. */ }
        return null;
    }
    function imagePath(value) {
        return typeof value === 'string' && /^assets\/images\/instagram\/[A-Za-z0-9._-]+\.(jpg|jpeg|png|webp)$/.test(value) ? value : null;
    }
    function image(source, alt) {
        const img = document.createElement('img');
        img.src = source;
        img.alt = alt;
        img.loading = 'lazy';
        img.decoding = 'async';
        img.width = 800;
        img.height = 1000;
        return img;
    }
    function link(href) {
        const anchor = document.createElement('a');
        anchor.href = href;
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
        return anchor;
    }
    function enableCarousel(container, previous, next) {
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
        function move(direction) {
            const step = container.firstElementChild?.getBoundingClientRect().width || container.clientWidth;
            const gap = parseFloat(getComputedStyle(container).columnGap) || 0;
            container.scrollBy({ left: direction * (step + gap), behavior: reduced.matches ? 'instant' : 'smooth' });
        }
        container.addEventListener('keydown', event => {
            if (event.target !== container || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
            event.preventDefault();
            move(event.key === 'ArrowRight' ? 1 : -1);
        });
        if (!previous || !next) return;
        function refresh() {
            previous.disabled = container.scrollLeft <= 1;
            next.disabled = container.scrollLeft + container.clientWidth >= container.scrollWidth - 1;
        }
        previous.addEventListener('click', () => move(-1));
        next.addEventListener('click', () => move(1));
        container.addEventListener('scroll', refresh, { passive: true });
        new ResizeObserver(refresh).observe(container);
        refresh();
    }

    async function load() {
        try {
            const response = await fetch(dataUrl, { signal: AbortSignal.timeout(8000) });
            if (!response.ok) return;
            const data = await response.json();
            if (data.username !== 'cajs_joinery' || !Array.isArray(data.posts)) return;
            let photoCount = 0;
            for (const post of data.posts.slice(0, 12)) {
                const href = postUrl(post.permalink);
                const preview = imagePath(post.preview);
                if (!href || !preview) continue;
                const caption = typeof post.caption === 'string' ? post.caption : '';
                const alt = caption.slice(0, 180) || 'Recent work from CAJS';
                const article = document.createElement('article');
                article.className = 'instagram-card';
                const anchor = link(href);
                anchor.append(image(preview, alt));
                const copy = document.createElement('div');
                copy.className = 'instagram-card-copy';
                const handle = document.createElement('span');
                handle.textContent = post.mediaType === 'VIDEO' ? '@cajs_joinery · Watch on Instagram' : '@cajs_joinery · View on Instagram';
                copy.append(handle);
                if (caption) {
                    const text = document.createElement('p');
                    text.textContent = caption;
                    copy.append(text);
                }
                anchor.append(copy);
                article.append(anchor);
                feed.append(article);
                for (const photo of Array.isArray(post.images) ? post.images : []) {
                    const source = imagePath(photo.src);
                    if (!source || photoCount >= 24) continue;
                    const project = link(href);
                    project.className = 'project-image';
                    project.append(image(source, alt));
                    gallery.append(project);
                    photoCount++;
                }
            }
            if (feed.childElementCount) {
                updates.hidden = false;
                enableCarousel(feed, document.getElementById('instagram-previous'), document.getElementById('instagram-next'));
            }
            if (photoCount) {
                gallery.hidden = false;
                fallback.hidden = true;
                enableCarousel(gallery);
            }
        } catch { /* A failed feed must not block the rest of the website. */ }
    }
    load();
})();
