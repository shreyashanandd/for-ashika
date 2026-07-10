const landingPage = document.querySelector(".landing-page");
const giftButton = document.querySelector("[data-album-target]");
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (giftButton) {
    const setGiftButtonReady = () => {
        giftButton.classList.add("is-ready");
        giftButton.removeAttribute("aria-disabled");
        giftButton.removeAttribute("tabindex");
    };

    const readyTimer = prefersReducedMotion
        ? window.setTimeout(setGiftButtonReady, 0)
        : window.setTimeout(setGiftButtonReady, 4200);

    giftButton.addEventListener("click", () => {
        if (!giftButton.classList.contains("is-ready")) {
            return;
        }

        window.clearTimeout(readyTimer);
        landingPage?.classList.add("is-leaving");

        window.setTimeout(() => {
            window.location.href = giftButton.dataset.albumTarget;
        }, 620);
    });
}
