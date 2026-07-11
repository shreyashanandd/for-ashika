const landingPage = document.querySelector(".landing-page");
const giftButton = document.querySelector("[data-album-target]");
const butterflyField = document.querySelector("[data-butterfly-field]");
const butterflyCurtain = document.querySelector("[data-butterfly-curtain]");
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const buttonReadyDelay = 9000;
const transitionDelay = prefersReducedMotion ? 120 : 3200;

const butterflyPaths = [
    { x: -18, y: -13, midX: -6, midY: -7, startX: -0.4, rotate: -18, scale: 0.86, sway: 26, delay: 0, duration: 1900, size: 0.58 },
    { x: 15, y: -15, midX: 4, midY: -8, startX: 0.3, rotate: 14, scale: 0.72, sway: -20, delay: 90, duration: 2080, size: 0.52 },
    { x: -8, y: -20, midX: -2, midY: -10, startX: -0.1, rotate: 34, scale: 0.95, sway: 24, delay: 150, duration: 2200, size: 0.64 },
    { x: 7, y: -22, midX: 1.5, midY: -11, startX: 0.1, rotate: -28, scale: 1.04, sway: -26, delay: 210, duration: 2360, size: 0.7 },
    { x: -24, y: -9, midX: -8, midY: -5, startX: -0.5, rotate: 8, scale: 0.68, sway: 18, delay: 270, duration: 1980, size: 0.5 },
    { x: 24, y: -10, midX: 8, midY: -6, startX: 0.5, rotate: 28, scale: 0.78, sway: -16, delay: 330, duration: 2140, size: 0.56 },
    { x: -31, y: -18, midX: -10, midY: -10, startX: -0.2, rotate: -38, scale: 0.76, sway: 32, delay: 390, duration: 2500, size: 0.54 },
    { x: 32, y: -19, midX: 11, midY: -10, startX: 0.2, rotate: 42, scale: 0.82, sway: -30, delay: 470, duration: 2620, size: 0.6 },
    { x: -3, y: -26, midX: -5, midY: -13, startX: 0, rotate: -8, scale: 0.9, sway: 18, delay: 560, duration: 2720, size: 0.62 },
    { x: 18, y: -24, midX: 6, midY: -12, startX: 0.25, rotate: -16, scale: 0.88, sway: -22, delay: 650, duration: 2860, size: 0.58 },
    { x: -36, y: -13, midX: -13, midY: -7, startX: -0.4, rotate: 30, scale: 0.62, sway: 26, delay: 760, duration: 2440, size: 0.48 },
    { x: 38, y: -14, midX: 13, midY: -8, startX: 0.4, rotate: -32, scale: 0.66, sway: -24, delay: 850, duration: 2520, size: 0.5 },
];

const releaseButterflies = () => {
    if (!butterflyField || prefersReducedMotion) {
        return;
    }

    const fragment = document.createDocumentFragment();

    const transitionPaths = butterflyPaths.concat(butterflyPaths.slice(0, 6));

    transitionPaths.forEach((path, index) => {
        const butterfly = document.createElement("span");
        butterfly.className = "butterfly-burst butterfly-transition";
        butterfly.style.setProperty("--butterfly-x", `${path.x}rem`);
        butterfly.style.setProperty("--butterfly-y", `${path.y}rem`);
        butterfly.style.setProperty("--butterfly-mid-x", `${path.midX}rem`);
        butterfly.style.setProperty("--butterfly-mid-y", `${path.midY}rem`);
        butterfly.style.setProperty("--butterfly-start-x", `${path.startX}rem`);
        butterfly.style.setProperty("--butterfly-rotate", `${path.rotate}deg`);
        butterfly.style.setProperty("--butterfly-scale", String(path.scale));
        butterfly.style.setProperty("--butterfly-sway", `${path.sway}deg`);
        butterfly.style.setProperty("--butterfly-delay", `${path.delay}ms`);
        butterfly.style.setProperty("--butterfly-duration", `${path.duration}ms`);
        butterfly.style.setProperty("--butterfly-size", `${path.size}rem`);
        butterfly.style.setProperty("--sweep-top", `${6 + ((index * 13) % 88)}%`);
        butterfly.style.setProperty("--sweep-delay", `${index * 75}ms`);
        butterfly.style.setProperty("--sweep-duration", `${2200 + (index % 4) * 180}ms`);
        butterfly.style.setProperty("--sweep-scale", `${0.72 + (index % 5) * 0.1}`);
        const lane = index % 6;
        const row = Math.floor(index / 6);
        const startX = [-58, -42, -24, 24, 42, 58][lane];
        const endX = [52, 38, 20, -20, -38, -52][lane];
        butterfly.style.setProperty("--flight-start-x", `${startX + row * 4}vw`);
        butterfly.style.setProperty("--flight-start-y", `${35 + row * 10}vh`);
        butterfly.style.setProperty("--flight-mid-x", `${(lane - 2.5) * 9}vw`);
        butterfly.style.setProperty("--flight-mid-y", `${(row - 1) * 12}vh`);
        butterfly.style.setProperty("--flight-end-x", `${endX - row * 3}vw`);
        butterfly.style.setProperty("--flight-end-y", `${-34 + row * 12}vh`);
        fragment.append(butterfly);
    });

    butterflyField.replaceChildren(fragment);
    butterflyField.classList.add("is-releasing");
    butterflyCurtain?.classList.add("is-active");
};

if (giftButton) {
    const setGiftButtonReady = () => {
        giftButton.classList.add("is-ready");
        giftButton.removeAttribute("aria-disabled");
        giftButton.removeAttribute("tabindex");
    };

    const readyTimer = prefersReducedMotion
        ? window.setTimeout(setGiftButtonReady, 0)
        : window.setTimeout(setGiftButtonReady, buttonReadyDelay);

    giftButton.addEventListener("click", () => {
        if (!giftButton.classList.contains("is-ready")) {
            return;
        }

        window.clearTimeout(readyTimer);
        giftButton.classList.remove("is-ready");
        giftButton.setAttribute("aria-disabled", "true");
        giftButton.setAttribute("tabindex", "-1");
        landingPage?.classList.add("is-opening");
        releaseButterflies();

        window.setTimeout(() => {
            landingPage?.classList.add("is-leaving");
        }, prefersReducedMotion ? 0 : 2200);

        window.setTimeout(() => {
            window.location.href = giftButton.dataset.albumTarget || "scanner.html";
        }, transitionDelay);
    });
}
