/* ==================== Navigation ==================== */

const header = document.getElementById('siteHeader');
const menu = document.getElementById('navLinks');
const menuButton = document.querySelector('.menu-button');

function setMenu(open) {
    menu.classList.toggle('open', open);
    menuButton.setAttribute('aria-expanded', String(open));
    syncHeader();
}
/* The bar is transparent and sits at the top of the page; it scrolls away with the page.
   On a dark photo hero it uses white text and the white logo, elsewhere dark text and the dark logo. */
const heroSection = document.querySelector('.hero');
const brandLogo = document.querySelector('.brand img');
/* paths are built from where this script lives, so pages inside folders (people/...) work too */
const SITE_ROOT = new URL('.', document.currentScript.src).href;
const LOGO_ON_DARK = SITE_ROOT + 'logo/logo.png';
const LOGO_ON_LIGHT = SITE_ROOT + 'logo/logo-dark.png';

function useLogo(img, file) {
    if (!img || img.getAttribute('src') === file) return;
    img.onerror = () => { img.onerror = null; img.src = LOGO_ON_DARK; };
    img.src = file;
}
const pageHero = document.querySelector('.page-hero');
function syncHeader() {
    const onDark = (!!heroSection && heroSection.classList.contains('has-photo'))
        || (!!pageHero && pageHero.classList.contains('dark-hero'));
    header.classList.toggle('on-dark', onDark);
    useLogo(brandLogo, onDark ? LOGO_ON_DARK : LOGO_ON_LIGHT);
}
document.querySelectorAll('footer img').forEach(img => useLogo(img, LOGO_ON_LIGHT));
menuButton.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
menu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));
syncHeader();

/* ==================== Starfield ==================== */

const canvas = document.getElementById('stars');
const ctx = canvas ? canvas.getContext('2d') : null;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let stars = [];
let width = 0;
let height = 0;
let running = true;

function resizeCanvas() {
    if (!canvas) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    const count = Math.round(Math.min(260, width * height / 5200));
    stars = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: Math.random() * 1.2 + .2,
        opacity: Math.random() * .7 + .15,
        phase: Math.random() * Math.PI * 2
    }));
    drawStars(0);
}

function drawStars(time) {
    if (!canvas) return;
    ctx.clearRect(0, 0, width, height);
    for (const star of stars) {
        const twinkle = reducedMotion ? 1 : .72 + .28 * Math.sin(time * .001 + star.phase);
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,' + (star.opacity * twinkle) + ')';
        ctx.fill();
    }
}

function loop(time) {
    if (running) drawStars(time);
    requestAnimationFrame(loop);
}

resizeCanvas();
window.addEventListener('resize', resizeCanvas);

if (reducedMotion) {
    document.querySelectorAll('animateMotion').forEach(node => node.remove());
} else {
    /* pause the starfield when the hero is off screen */
    if (canvas && 'IntersectionObserver' in window) {
        new IntersectionObserver(entries => { running = entries[0].isIntersecting; })
            .observe(canvas);
    }
    requestAnimationFrame(loop);
}

/* ==================== Optional photo backgrounds ==================== */

/* What was found on the last visit is remembered, so a reload shows the picture
   at once instead of first drawing the default background and then swapping. */
function remembered(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch (err) { return null; }
}
function remember(key, value) {
    try {
        if (value) localStorage.setItem(key, JSON.stringify(value));
        else localStorage.removeItem(key);
    } catch (err) { /* storage unavailable: the page still works, it just fades in */ }
}
function isDarkPicture(img) {
    try {
        const c = document.createElement('canvas');
        c.width = 32; c.height = 16;
        const g = c.getContext('2d');
        g.drawImage(img, 0, 0, 32, 16);
        const d = g.getImageData(0, 0, 32, 16).data;
        let sum = 0;
        for (let k = 0; k < d.length; k += 4) sum += 0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2];
        return sum / (d.length / 4) < 115;
    } catch (err) { return null; }   /* picture could not be read */
}

document.querySelectorAll('.photo[data-photo]').forEach(layer => {
    const box = layer.parentElement;
    const key = 'ow-photo:' + location.pathname + ':' + layer.dataset.photo;
    /* class "dark-hero" or "light-hero" written in the page decides by hand */
    const byHand = box.classList.contains('dark-hero') || box.classList.contains('light-hero');
    const judged = box.classList.contains('page-hero') && !byHand;

    function show(url, dark, instant) {
        if (instant) {
            layer.style.transition = 'none';
            requestAnimationFrame(() => requestAnimationFrame(() => { layer.style.transition = ''; }));
        }
        layer.style.backgroundImage = 'url("' + url + '")';
        layer.classList.add('loaded');
        box.classList.add('has-photo');
        if (judged) box.classList.toggle('dark-hero', dark === true);
        syncHeader();
    }
    function clear() {
        layer.style.backgroundImage = '';
        layer.classList.remove('loaded');
        box.classList.remove('has-photo');
        if (judged) box.classList.remove('dark-hero');
        syncHeader();
    }

    const last = remembered(key);
    if (last && last.url) show(last.url, last.dark, true);

    let base = layer.dataset.photo;
    let extensions = ['.jpg', '.jpeg', '.png', '.webp'];
    /* a full file name such as image/earth.png also works */
    const named = base.match(/\.(jpe?g|png|webp|avif|gif)$/i);
    if (named) { extensions = [named[0]].concat(extensions); base = base.slice(0, -named[0].length); }

    (function attempt(i) {
        if (i >= extensions.length) {            /* no picture: keep the drawn background */
            if (last) { clear(); remember(key, null); }
            return;
        }
        const probe = new Image();
        probe.onload = () => {
            const url = base + extensions[i];
            let dark = judged ? isDarkPicture(probe) : null;
            if (dark === null && last && last.url === url) dark = last.dark;
            show(url, dark, !!(last && last.url === url));
            remember(key, { url: url, dark: dark });
        };
        probe.onerror = () => attempt(i + 1);
        probe.src = base + extensions[i];
    })(0);
});

/* ==================== Card stamps ==================== */

/* A stamp sits beside the name. If even one name on the page is too long to leave room
   for it, every stamp moves to the bottom right corner, so they always line up alike. */
(function () {
    const cards = Array.from(document.querySelectorAll('.person-card[data-tag]'));
    if (!cards.length) return;
    const fixed = new Set(cards.filter(card => card.hasAttribute('data-tag-at')));   /* set by hand in the page */
    const free = cards.filter(card => !fixed.has(card));
    function place() {
        free.forEach(card => card.removeAttribute('data-tag-at'));
        const crowded = free.some(card => {
            const name = card.querySelector('h3');
            if (!name) return false;
            const range = document.createRange();
            range.selectNodeContents(name);
            return range.getBoundingClientRect().right > card.getBoundingClientRect().right - 16 - 90;
        });
        if (crowded) free.forEach(card => card.setAttribute('data-tag-at', 'bottom'));
    }
    place();
    window.addEventListener('load', place);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
    let timer;
    window.addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(place, 120); });
})();

/* ==================== Year ==================== */

document.getElementById('year').textContent = new Date().getFullYear();
