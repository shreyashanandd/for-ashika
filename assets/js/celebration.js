import {
    areCoreMemoriesComplete,
    isFinalGiftUnlocked,
    progressionRoutes,
    unlockFinalGift,
} from "../../js/progression.js";

const page = document.querySelector("[data-celebration-page]");
const giftButton = document.querySelector("[data-final-gift-button]");
const status = document.querySelector("[data-celebration-status]");
const copy = document.querySelector("[data-celebration-copy]");
const fallback = document.querySelector("[data-celebration-fallback]");

const setLockedState = () => {
    page?.classList.add("is-locked");

    if (giftButton) {
        giftButton.disabled = true;
        giftButton.setAttribute("aria-disabled", "true");
    }

    if (copy) {
        copy.textContent = "The final gift appears after the first eleven memories have been found.";
    }

    if (status) {
        status.textContent = "Keep scanning your magazine. The final gift will wait here.";
    }

    if (fallback) {
        fallback.hidden = false;
    }
};

const openFinalGift = () => {
    if (!areCoreMemoriesComplete()) {
        setLockedState();
        return;
    }

    unlockFinalGift();
    page?.classList.add("is-opening");

    if (giftButton) {
        giftButton.disabled = true;
        giftButton.setAttribute("aria-disabled", "true");
    }

    if (status) {
        status.textContent = "The final memory is unlocked. Opening now.";
    }

    window.setTimeout(() => {
        window.location.assign(progressionRoutes.finalMemoryFromRoot);
    }, 1200);
};

if (!areCoreMemoriesComplete()) {
    setLockedState();
} else if (isFinalGiftUnlocked() && status) {
    status.textContent = "The final gift is already unlocked. Open it again whenever you are ready.";
}

giftButton?.addEventListener("click", openFinalGift);
