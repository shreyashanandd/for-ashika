import {
    areCoreMemoriesComplete,
    beginFinalUnlockSequence,
    completeFinalUnlockSequence,
    getCompletionCount,
    getProgress,
    isFinalGiftUnlocked,
    progressionRoutes,
    unlockFinalGift,
} from "../../js/progression.js";

const page = document.querySelector("[data-celebration-page]");
const giftButton = document.querySelector("[data-final-gift-button]");
const status = document.querySelector("[data-celebration-status]");
const copy = document.querySelector("[data-celebration-copy]");
const fallback = document.querySelector("[data-celebration-fallback]");
const revealHost = document.querySelector("[data-final-memory-reveal]");
const finalAutoPlayKey = "forAshika:finalMemoryAutoplay";
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const sequenceTimers = [];

const setStatus = (message) => {
    if (status) {
        status.textContent = message;
    }
};

const setGiftDisabled = (disabled) => {
    if (!giftButton) {
        return;
    }

    giftButton.disabled = disabled;
    giftButton.setAttribute("aria-disabled", String(disabled));
};

const schedule = (callback, delay) => {
    const timer = window.setTimeout(callback, prefersReducedMotion ? 0 : delay);
    sequenceTimers.push(timer);
};

const clearSequence = () => {
    while (sequenceTimers.length) {
        window.clearTimeout(sequenceTimers.pop());
    }
};

const saveFinalAutoplayHandoff = () => {
    try {
        sessionStorage.setItem(finalAutoPlayKey, JSON.stringify({
            trackId: 12,
            createdAt: Date.now(),
        }));
    } catch {
        // The final memory still opens if session storage is unavailable.
    }
};

const openFinalMemory = () => {
    if (!areCoreMemoriesComplete()) {
        setLockedState();
        return;
    }

    if (!unlockFinalGift()) {
        setLockedState();
        return;
    }

    clearSequence();
    saveFinalAutoplayHandoff();
    setGiftDisabled(true);
    page?.classList.add("is-final-gift-opening", "is-opening", "is-memory-blooming");
    setStatus("Opening the final memory.");

    const openButton = revealHost?.querySelector("[data-open-final-gift]");
    if (openButton) {
        openButton.disabled = true;
        openButton.setAttribute("aria-disabled", "true");
    }

    window.setTimeout(() => {
        page?.classList.add("is-final-crossfading");
    }, prefersReducedMotion ? 0 : 520);

    window.setTimeout(() => {
        window.location.assign(progressionRoutes.finalMemoryFromRoot);
    }, prefersReducedMotion ? 0 : 1720);
};

const renderFinalGiftButton = ({ quiet = false } = {}) => {
    completeFinalUnlockSequence();
    page?.classList.add("is-final-unlocked", "is-final-button-revealed");

    if (copy) {
        copy.textContent = quiet
            ? "Open the final gift whenever you are ready."
            : "You've reached the final page.";
    }

    setStatus("One Last Memory is ready.");
    setGiftDisabled(true);

    if (!revealHost) {
        return;
    }

    revealHost.hidden = false;
    revealHost.innerHTML = `
        <article class="final-memory-card" aria-labelledby="final-memory-title">
            <span class="final-memory-gift-mark" aria-hidden="true">🎁</span>
            <p class="caption text-accent">One Last Memory</p>
            <h2 id="final-memory-title" class="heading-2 text-balance">One Last Memory</h2>
            <p class="small text-muted">You've reached the final page.</p>
            <button class="button button-cta final-memory-open-button" type="button" data-open-final-gift>
                Open the Final Gift
            </button>
        </article>
    `;

    revealHost.querySelector("[data-open-final-gift]")?.addEventListener("click", openFinalMemory);
};

const setLockedState = () => {
    const count = getCompletionCount();

    clearSequence();
    page?.classList.add("is-locked");
    setGiftDisabled(true);

    if (copy) {
        copy.textContent = `The final gift appears after the first eleven memories have been completed. ${count} / 11 are complete.`;
    }

    setStatus("Keep opening your magazine memories. The final gift will wait here.");

    if (fallback) {
        fallback.hidden = false;
    }
};

const runFinalUnlockSequence = () => {
    if (!areCoreMemoriesComplete()) {
        setLockedState();
        return;
    }

    const progress = getProgress();
    if (isFinalGiftUnlocked() || progress.finalUnlockSequenceCompletedAt) {
        renderFinalGiftButton({ quiet: true });
        return;
    }

    clearSequence();
    beginFinalUnlockSequence();
    page?.classList.remove("is-locked");
    page?.classList.add("is-sequence-started");
    setGiftDisabled(true);

    if (fallback) {
        fallback.hidden = true;
    }

    if (copy) {
        copy.textContent = "Something quiet is opening...";
    }

    setStatus("Every memory has been found.");

    schedule(() => page?.classList.add("is-soft-fading"), 180);
    schedule(() => page?.classList.add("is-cat-entering"), 820);
    schedule(() => page?.classList.add("is-gift-appearing"), 1780);
    schedule(() => page?.classList.add("is-gift-nudging"), 2600);
    schedule(() => page?.classList.add("is-opening"), 3440);
    schedule(() => page?.classList.add("is-memory-blooming"), 4320);
    schedule(() => {
        page?.classList.add("is-message-one");
        if (copy) {
            copy.textContent = "You found every memory.";
        }
        setStatus("You found every memory.");
    }, 5520);
    schedule(() => {
        page?.classList.add("is-message-two");
        if (copy) {
            copy.textContent = "But there is still one more...";
        }
        setStatus("One more memory is appearing.");
    }, 7460);
    schedule(() => renderFinalGiftButton(), 9300);
};

const openFinalGift = () => {
    if (!areCoreMemoriesComplete()) {
        setLockedState();
        return;
    }

    runFinalUnlockSequence();
};

if (!areCoreMemoriesComplete()) {
    setLockedState();
} else {
    runFinalUnlockSequence();
}

giftButton?.addEventListener("click", openFinalGift);
