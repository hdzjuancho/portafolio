// Transiciones: zoom desde el centro (de 0 a su tamaño normal).
// La animación está en style.css (paginaEntra / .zoom-seccion).

// ENTRADA A UNA PÁGINA: el zoom nace del centro de lo que se ve en pantalla.
(function () {
    const hash = location.hash;
    const base = location.pathname + location.search;

    function irAlAncla(id) {
        const el = document.getElementById(id);
        if (!el) return;
        const top = el.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top, behavior: 'instant' });
    }

    if (hash) {
        const id = decodeURIComponent(hash.slice(1));
        history.replaceState(null, '', base); // evita el scroll nativo prematuro

        requestAnimationFrame(() => {
            irAlAncla(id);
            requestAnimationFrame(() => irAlAncla(id));
        });

        window.addEventListener('load', () => {
            irAlAncla(id);
            setTimeout(() => {
                irAlAncla(id);
                history.replaceState(null, '', base + hash);
            }, 300);
        }, { once: true });
    }

    document.body.style.transformOrigin = `50% ${window.scrollY + window.innerHeight / 2}px`;
})();

// PORTADA -> OBRAS: salto directo a la sección y ella crece desde el centro
(function () {
    const hero = document.querySelector('.hero');
    const obras = document.getElementById('obras');
    if (!hero || !obras) return;

    hero.addEventListener('click', (e) => {
        e.preventDefault();
        const top = obras.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top, behavior: 'instant' });
        obras.classList.remove('zoom-seccion');
        void obras.offsetWidth;
        obras.classList.add('zoom-seccion');
        obras.addEventListener('animationend', () => obras.classList.remove('zoom-seccion'), { once: true });
        history.replaceState(null, '', '#obras');
    });
})();

// SALIDA DE UNA PÁGINA A OTRA: fundido
document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a) return;

    if (a.target === '_blank' || a.hasAttribute('download')) return;
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname && url.hash) return;
    if (url.href === location.href) return;

    e.preventDefault();
    document.body.classList.add('saliendo');
    setTimeout(() => { location.href = url.href; }, 300);
});

// Si el usuario vuelve con el botón "atrás", la página no debe quedar invisible
window.addEventListener('pageshow', (e) => {
    if (e.persisted) document.body.classList.remove('saliendo');
});

// FADE-IN DE IMÁGENES: las que tardan en cargar aparecen con un fundido
(function () {
    const objetivo = (img) => img.closest('.draggable-img-wrapper') || img;

    function preparar(img) {
        if (img.closest('.obra-item-3d') || img.complete) return;
        if (!img.getAttribute('src')) return;
        objetivo(img).classList.add('cargando');
        setTimeout(() => revelar(img), 8000);
    }

    function revelar(img) {
        const t = objetivo(img);
        if (!t.classList.contains('cargando')) return;
        t.classList.remove('cargando');
        t.classList.add('fade-listo');
    }

    document.querySelectorAll('img').forEach(preparar);

    if (document.body) {
        new MutationObserver((mutaciones) => {
            mutaciones.forEach((m) => m.addedNodes.forEach((nodo) => {
                if (nodo.nodeType !== 1) return;
                if (nodo.tagName === 'IMG') preparar(nodo);
                else if (nodo.querySelectorAll) nodo.querySelectorAll('img').forEach(preparar);
            }));
        }).observe(document.body, { childList: true, subtree: true });
    }

    document.addEventListener('load', (e) => {
        if (e.target && e.target.tagName === 'IMG') revelar(e.target);
    }, true);

    document.addEventListener('error', (e) => {
        const img = e.target;
        if (!img || img.tagName !== 'IMG') return;
        if (img.closest('.draggable-img-wrapper') && !img.dataset.intentado) return;
        revelar(img);
    }, true);
})();