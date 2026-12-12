// AL RECARGAR (F5): empezar siempre desde arriba, con la portada cerrada.
// El navegador restaura el scroll por su cuenta y a veces lo hace DESPUÉS de que
// carga este script, así que se fuerza el inicio varias veces durante el primer
// instante y se deja de hacerlo en cuanto la persona interactúa.
(function () {
    const nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    if (!nav || nav.type !== 'reload') return;

    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);

    const irArriba = () => window.scrollTo({ top: 0, behavior: 'instant' });
    const temporizadores = [];
    let activo = true;

    function parar() {
        if (!activo) return;
        activo = false;
        temporizadores.forEach(clearTimeout);
        ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach((ev) =>
            window.removeEventListener(ev, parar));
    }
    ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach((ev) =>
        window.addEventListener(ev, parar, { passive: true }));

    function forzar() { if (activo) irArriba(); }

    irArriba();
    document.addEventListener('DOMContentLoaded', forzar);
    window.addEventListener('load', () => {
        forzar();
        if ('scrollRestoration' in history) history.scrollRestoration = 'auto';
    }, { once: true });
    window.addEventListener('pageshow', forzar);
    [50, 150, 300, 600, 1000].forEach((ms) => temporizadores.push(setTimeout(forzar, ms)));
    setTimeout(parar, 1100);
})();

// Efecto cortinilla: la portada sube y revela la sección de obras,
// que permanece "anclada" debajo hasta que la portada desaparece.
// Además, el título de la portada sube más despacio y se desvanece (parallax).
(function () {
    const hero = document.querySelector('.hero');
    const obras = document.getElementById('obras');
    if (!hero || !obras) return;

    // Respeta a quien prefiere menos movimiento
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    // Ajustes del parallax del texto
    const VELOCIDAD_TEXTO = 0.45;   // 0 = se mueve con la portada, 1 = queda fijo
    const DESVANECER_EN   = 0.6;    // fracción de la portada en la que desaparece (0-1)

    let alturaHero = hero.offsetHeight;
    let pendiente = false;

    function actualizar() {
        pendiente = false;
        const s = Math.min(Math.max(window.scrollY, 0), alturaHero);

        // Cortinilla: en s = 0 la sección está subida (oculta tras la portada);
        // en s = alturaHero llega a su posición natural (sin transform).
        obras.style.transform = s >= alturaHero ? '' : `translate3d(0, ${s - alturaHero}px, 0)`;
        // Capa propia solo mientras se usa; mantenerla siempre consume memoria y laguea
        obras.style.willChange = s >= alturaHero ? 'auto' : 'transform';

        // Parallax del texto: contrarresta parte del scroll y se desvanece
        const opacidad = Math.max(0, 1 - s / (alturaHero * DESVANECER_EN));
        hero.style.setProperty('--texto-y', `${s * VELOCIDAD_TEXTO}px`);
        hero.style.setProperty('--texto-o', opacidad.toFixed(3));
    }

    function pedirActualizacion() {
        if (pendiente) return;
        pendiente = true;
        requestAnimationFrame(actualizar);
    }

    window.addEventListener('scroll', pedirActualizacion, { passive: true });
    window.addEventListener('resize', () => {
        alturaHero = hero.offsetHeight;
        pedirActualizacion();
    });
    window.addEventListener('load', () => {
        alturaHero = hero.offsetHeight;
        actualizar();
    });
    // Al volver con el botón "atrás" el navegador restaura el scroll
    window.addEventListener('pageshow', pedirActualizacion);

    actualizar();
})();

// INERCIA DE SCROLL: la rueda del ratón/trackpad mueve un "destino" y la página
// lo persigue suavemente, así que sigue deslizándose un poco tras dejar de scrollear.
// En táctil se mantiene el scroll nativo (ya tiene inercia propia).
(function () {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const INERCIA = 0.08;      // 0.04 = muy suave y largo · 0.15 = más ágil
    const VELOCIDAD = 1;       // multiplica la distancia de cada giro de rueda

    let objetivo = window.scrollY;
    let actual = window.scrollY;
    let animando = false;

    const maximo = () => document.documentElement.scrollHeight - window.innerHeight;
    const limitar = (v) => Math.min(Math.max(v, 0), Math.max(maximo(), 0));

    function paso() {
        actual += (objetivo - actual) * INERCIA;
        if (Math.abs(objetivo - actual) < 0.5) {
            actual = objetivo;
            animando = false;
        }
        window.scrollTo({ top: actual, behavior: 'instant' });
        if (animando) requestAnimationFrame(paso);
    }

    // La inercia solo actúa en la zona de la cortinilla (la portada). Más abajo se deja
    // el scroll nativo del navegador, que va por el hilo de composición y es mucho
    // más fluido con muchas imágenes (sección 3D).
    const heroZona = document.querySelector('.hero');
    const zona = () => (heroZona ? heroZona.offsetHeight : 0);

    window.addEventListener('wheel', (e) => {
        if (e.ctrlKey) return; // zoom del navegador
        if (!heroZona) return;
        if (!animando) {
            const y = window.scrollY;
            if (y > zona() + 1) return;                    // ya pasó la portada: nativo
            if (y >= zona() - 1 && e.deltaY > 0) return;   // en el borde bajando: nativo
        }
        e.preventDefault();

        let delta = e.deltaY;
        if (e.deltaMode === 1) delta *= 32;                  // líneas
        else if (e.deltaMode === 2) delta *= window.innerHeight; // páginas

        // Si el scroll cambió por otro medio, parte de la posición real
        if (!animando) actual = window.scrollY;
        objetivo = Math.min(limitar((animando ? objetivo : actual) + delta * VELOCIDAD), zona());

        if (!animando) {
            animando = true;
            requestAnimationFrame(paso);
        }
    }, { passive: false });

    // CLIC EN LA PORTADA: se desliza hasta las obras con la misma inercia.
    // (El ancla nativa #obras ya no sirve: con la cortinilla, la sección está
    // "subida" bajo la portada y el navegador cree que ya está en pantalla.)
    const heroClic = document.querySelector('.hero');
    if (heroClic) {
        heroClic.addEventListener('click', (e) => {
            e.preventDefault();
            if (!animando) actual = window.scrollY;
            objetivo = limitar(heroClic.offsetHeight);
            if (!animando) {
                animando = true;
                requestAnimationFrame(paso);
            }
        });
    }

    // Cualquier scroll que no venga de la animación (teclado, barra, anclas, táctil)
    // sincroniza las posiciones para que no haya saltos.
    window.addEventListener('scroll', () => {
        if (animando) return;
        actual = objetivo = window.scrollY;
    }, { passive: true });
})();