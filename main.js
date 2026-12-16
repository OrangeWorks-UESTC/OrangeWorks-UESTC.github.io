/* ==================== Navigation ==================== */

const header = document.getElementById('siteHeader');
const menu = document.getElementById('navLinks');
const menuButton = document.querySelector('.menu-button');

function setMenu(open) {
    menu.classList.toggle('open', open);
    menuButton.setAttribute('aria-expanded', String(open));
    syncHeader();
}
/* Over a dark photo hero the bar is transparent with white text and the white logo.
   Once the hero has scrolled past, it turns white with dark text and the dark logo. */
const heroSection = document.querySelector('.hero');
const brandLogo = document.querySelector('.brand img');
const LOGO_ON_DARK = 'logo/logo.png';
const LOGO_ON_LIGHT = 'logo/logo-dark.png';
new Image().src = LOGO_ON_LIGHT;

function useLogo(img, file) {
    if (!img || img.getAttribute('src') === file) return;
    img.onerror = () => { img.onerror = null; img.src = LOGO_ON_DARK; };
    img.src = file;
}
function syncHeader() {
    const open = menu.classList.contains('open');
    const overDark = !!heroSection && heroSection.classList.contains('has-photo') && !open
        && window.scrollY < heroSection.offsetHeight - header.offsetHeight;
    header.classList.toggle('over-dark', overDark);
    header.classList.toggle('solid', !overDark && (window.scrollY > 40 || open));
    useLogo(brandLogo, overDark ? LOGO_ON_DARK : LOGO_ON_LIGHT);
}
document.querySelectorAll('footer img').forEach(img => useLogo(img, LOGO_ON_LIGHT));
menuButton.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
menu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));
window.addEventListener('scroll', syncHeader, { passive: true });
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

document.querySelectorAll('.photo[data-photo]').forEach(layer => {
    let base = layer.dataset.photo;
    let extensions = ['.jpg', '.jpeg', '.png', '.webp'];
    /* a full file name such as image/earth.png also works */
    const named = base.match(/\.(jpe?g|png|webp|avif|gif)$/i);
    if (named) { extensions = [named[0]].concat(extensions); base = base.slice(0, -named[0].length); }
    (function attempt(i) {
        if (i >= extensions.length) return;
        const probe = new Image();
        probe.onload = () => {
            layer.style.backgroundImage = 'url("' + base + extensions[i] + '")';
            layer.classList.add('loaded');
            layer.parentElement.classList.add('has-photo');
            syncHeader();
        };
        probe.onerror = () => attempt(i + 1);
        probe.src = base + extensions[i];
    })(0);
});

/* ==================== Year ==================== */

document.getElementById('year').textContent = new Date().getFullYear();
