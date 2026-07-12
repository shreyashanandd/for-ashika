const landingPage = document.querySelector(".landing-page");
const catScene = document.querySelector(".landing-cat-scene");
const giftButton = document.querySelector("[data-album-target]");
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const catEntranceDelay = 1050;
const catIdleTimers = [];
const transitionTimers = [];

const bloomTiming = {
    start: 760,
    retireScene: 1480,
    revealPreview: 2060,
    navigate: 3670,
};

const randomBetween = (min, max) => Math.round(min + Math.random() * (max - min));

const clearTimers = (timers) => {
    while (timers.length) {
        window.clearTimeout(timers.pop());
    }
};

const scheduleTransition = (callback, delay) => {
    const timer = window.setTimeout(callback, delay);
    transitionTimers.push(timer);
};

const stopCatIdle = () => {
    clearTimers(catIdleTimers);

    landingPage?.classList.remove(
        "is-cat-blinking",
        "is-cat-ear-twitching",
        "is-cat-head-tilting",
        "is-cat-looking-gift",
        "is-cat-looking-visitor",
        "is-opening",
    );
};

const cueCatMotion = (className, duration, propertyName) => {
    if (!landingPage || landingPage.classList.contains("is-opening")) {
        return;
    }

    if (propertyName) {
        landingPage.style.setProperty(propertyName, `${duration}ms`);
    }

    landingPage.classList.add(className);

    const timer = window.setTimeout(() => {
        landingPage.classList.remove(className);
    }, duration + 80);
    catIdleTimers.push(timer);
};

const scheduleCatMotion = ({ className, minDelay, maxDelay, minDuration, maxDuration, propertyName }) => {
    const scheduleNext = () => {
        const timer = window.setTimeout(() => {
            if (!landingPage?.classList.contains("is-cat-settled") || landingPage.classList.contains("is-opening")) {
                return;
            }

            cueCatMotion(className, randomBetween(minDuration, maxDuration), propertyName);
            scheduleNext();
        }, randomBetween(minDelay, maxDelay));

        catIdleTimers.push(timer);
    };

    scheduleNext();
};

const scheduleIdleRhythmVariations = () => {
    const scheduleNext = () => {
        const timer = window.setTimeout(() => {
            if (!landingPage?.classList.contains("is-cat-settled") || landingPage.classList.contains("is-opening")) {
                return;
            }

            landingPage.style.setProperty("--cat-breathe-duration", `${randomBetween(4400, 5900)}ms`);
            landingPage.style.setProperty("--cat-tail-duration", `${randomBetween(4300, 6400)}ms`);
            scheduleNext();
        }, randomBetween(5200, 11200));

        catIdleTimers.push(timer);
    };

    scheduleNext();
};

const startCatIdle = () => {
    if (!landingPage || prefersReducedMotion) {
        return;
    }

    stopCatIdle();
    landingPage.style.setProperty("--cat-breathe-duration", `${randomBetween(4400, 5600)}ms`);
    landingPage.style.setProperty("--cat-tail-duration", `${randomBetween(4300, 6100)}ms`);

    scheduleCatMotion({ className: "is-cat-blinking", minDelay: 1400, maxDelay: 5200, minDuration: 160, maxDuration: 260, propertyName: "--cat-blink-duration" });
    scheduleCatMotion({ className: "is-cat-ear-twitching", minDelay: 4600, maxDelay: 11800, minDuration: 420, maxDuration: 680, propertyName: "--cat-ear-duration" });
    scheduleCatMotion({ className: "is-cat-head-tilting", minDelay: 3400, maxDelay: 9200, minDuration: 980, maxDuration: 1600, propertyName: "--cat-tilt-duration" });
    scheduleCatMotion({ className: "is-cat-looking-gift", minDelay: 2600, maxDelay: 7600, minDuration: 860, maxDuration: 1280, propertyName: "--cat-look-duration" });
    scheduleCatMotion({ className: "is-cat-looking-visitor", minDelay: 6200, maxDelay: 14000, minDuration: 900, maxDuration: 1400, propertyName: "--cat-look-duration" });
    scheduleIdleRhythmVariations();
};

const cleanLandingState = () => {
    stopCatIdle();

    landingPage?.classList.remove(
        "is-cat-entering",
        "is-cat-observing",
        "is-cat-settled",
        "is-button-revealed",
        "is-cat-blinking",
        "is-cat-ear-twitching",
        "is-cat-head-tilting",
        "is-cat-looking-gift",
        "is-cat-looking-visitor",
    );

    if (giftButton) {
        giftButton.classList.remove("is-ready");
        giftButton.setAttribute("aria-disabled", "true");
        giftButton.setAttribute("tabindex", "-1");
    }
};

const createNextPagePreview = (target) => new Promise((resolve) => {
    if (!landingPage || prefersReducedMotion || landingPage.querySelector(".memory-page-preview")) {
        resolve();
        return;
    }

    const preview = document.createElement("iframe");
    const previewUrl = new URL(target, window.location.href);
    let previewLoaded = false;
    let previewCanReveal = false;

    const revealPreview = () => {
        if (previewLoaded && previewCanReveal) {
            landingPage.classList.add("is-memory-preview-visible");
        }
    };

    previewUrl.searchParams.set("landingPreview", "1");
    preview.className = "memory-page-preview";
    preview.src = previewUrl.href;
    preview.title = "";
    preview.tabIndex = -1;
    preview.setAttribute("sandbox", "allow-same-origin");
    preview.setAttribute("aria-hidden", "true");

    preview.addEventListener("load", () => {
        previewLoaded = true;
        landingPage.classList.add("is-memory-preview-loaded");
        revealPreview();
        resolve();
    }, { once: true });

    landingPage.append(preview);

    scheduleTransition(() => {
        previewCanReveal = true;
        revealPreview();
    }, bloomTiming.revealPreview);

    scheduleTransition(resolve, bloomTiming.navigate);
});

if (giftButton) {
    const setGiftButtonReady = () => {
        giftButton.classList.add("is-ready");
        giftButton.removeAttribute("aria-disabled");
        giftButton.removeAttribute("tabindex");
    };

    if (prefersReducedMotion) {
        landingPage?.classList.add("is-cat-settled", "is-button-revealed");
        setGiftButtonReady();
    } else {
        window.setTimeout(() => landingPage?.classList.add("is-cat-entering"), catEntranceDelay);

        catScene?.addEventListener("animationend", (event) => {
            if (event.animationName === "landing-cat-enter") {
                landingPage?.classList.remove("is-cat-entering");
                landingPage?.classList.add("is-cat-observing");
            }

            if (event.animationName === "landing-cat-observe") {
                landingPage?.classList.remove("is-cat-observing");
                landingPage?.classList.add("is-cat-settled", "is-button-revealed");
                setGiftButtonReady();
                startCatIdle();
            }
        });
    }

    giftButton.addEventListener("click", () => {
        if (!giftButton.classList.contains("is-ready")) {
            return;
        }

        const target = giftButton.dataset.albumTarget || "scanner.html";
        let hasNavigated = false;

        clearTimers(transitionTimers);
        giftButton.classList.remove("is-ready");
        giftButton.setAttribute("aria-disabled", "true");
        giftButton.setAttribute("tabindex", "-1");
        stopCatIdle();

        if (prefersReducedMotion) {
            window.location.assign(target);
            return;
        }

        void fetch(target, { cache: "force-cache" }).catch(() => undefined);
        const previewReady = createNextPagePreview(target);

        landingPage?.classList.add("is-opening");

        scheduleTransition(() => {
            landingPage?.classList.add("is-memory-blooming");
        }, bloomTiming.start);

        scheduleTransition(() => {
            cleanLandingState();
            landingPage?.classList.add("is-memory-scene-retired");
        }, bloomTiming.retireScene);

        const navigateWhenCovered = () => {
            if (hasNavigated) {
                return;
            }

            hasNavigated = true;
            cleanLandingState();
            landingPage?.classList.add(
                "is-memory-blooming",
                "is-memory-scene-retired",
                "is-memory-navigating",
            );

            window.setTimeout(() => {
                window.location.assign(target);
            }, 180);
        };

        scheduleTransition(() => {
            previewReady.then(navigateWhenCovered);
        }, bloomTiming.navigate);
    });
}
