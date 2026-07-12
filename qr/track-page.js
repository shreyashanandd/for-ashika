import { initMusicPlayer } from "../js/audio.js";
import {
    areCoreMemoriesComplete,
    beginFinalUnlockSequence,
    finalMemoryId,
    getCompletionCount,
    getProgress,
    isFinalUnlocked,
    markMemoryCompleted,
    markMemoryUnlocked,
    markDarkArchiveReady,
    progressionRoutes,
    shouldGateFinalMemory,
} from "../js/progression.js";
import { getTrackById } from "../js/tracks.js";

const page = document.querySelector("[data-track-page]");
const playerHost = document.querySelector("[data-track-player-host]");
const status = document.querySelector("[data-track-page-status]");
const subtitle = document.querySelector("[data-track-page-subtitle]");
const backLink = document.querySelector(".track-page-back");
const scannerUnlockKey = "forAshika:scannerUnlock";
const memoryDiscoveryKey = "forAshika:memoryDiscovery";
const finalAutoPlayKey = "forAshika:finalMemoryAutoplay";
const scannerUnlockMaxAge = 5 * 60 * 1000;
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const formatTrackType = (type) => `${type.charAt(0).toUpperCase()}${type.slice(1)}`;

const setStatus = (message) => {
    if (status) {
        status.textContent = message;
    }
};

const consumeFreshSessionTrack = (key, trackId) => {
    try {
        const storedValue = sessionStorage.getItem(key);

        if (!storedValue) {
            return false;
        }

        sessionStorage.removeItem(key);

        const unlock = JSON.parse(storedValue);
        const isCurrentTrack = String(unlock.trackId) === String(trackId);
        const isFreshUnlock = Date.now() - Number(unlock.createdAt) <= scannerUnlockMaxAge;

        return isCurrentTrack && isFreshUnlock;
    } catch {
        return false;
    }
};

const playDiscoveryArrival = (player) => {
    if (!page) {
        return;
    }

    if (prefersReducedMotion) {
        page.classList.remove("is-discovery-arriving");
        page.classList.add("is-discovery-ready");
        player.dispatchEvent(new CustomEvent("memory-player:preview"));
        return;
    }

    window.requestAnimationFrame(() => {
        page.classList.add("is-discovery-ready");
    });

    window.setTimeout(() => {
        player.dispatchEvent(new CustomEvent("memory-player:preview"));
    }, 280);

    window.setTimeout(() => {
        page.classList.remove("is-discovery-arriving");
    }, 2600);
};

const configureBackNavigation = (openedFromScanner) => {
    if (!backLink || !openedFromScanner) {
        return;
    }

    backLink.href = "../../scanner.html";
    backLink.textContent = "Scan Another Memory";
    backLink.setAttribute("aria-label", "Scan another memory");
};

const shouldResumeFinalCelebration = () => {
    const progress = getProgress();

    return Boolean(
        progress.finalUnlockSequenceStartedAt
        && !progress.finalUnlockSequenceCompletedAt
        && !progress.finalMemoryUnlocked
        && areCoreMemoriesComplete()
    );
};

const launchFinalUnlockCelebration = ({ replace = false } = {}) => {
    page?.classList.add("is-final-unlock-departing");
    setStatus("Every memory has been found. Opening the final gift.");

    window.setTimeout(() => {
        if (replace) {
            window.location.replace(progressionRoutes.celebration);
            return;
        }

        window.location.assign(progressionRoutes.celebration);
    }, prefersReducedMotion ? 0 : 900);
};

const getFinalUnlockExitState = (trackId) => {
    const progress = getProgress();
    const completionCount = getCompletionCount();
    const isMemory11 = Number(trackId) === 11;
    const allCoreMemoriesComplete = completionCount >= 11;
    const finalMemoryUnlocked = Boolean(progress.finalMemoryUnlocked);
    const sequenceStarted = Boolean(progress.finalUnlockSequenceStartedAt);
    const sequenceCompleted = Boolean(progress.finalUnlockSequenceCompletedAt);

    return {
        allCoreMemoriesComplete,
        canResumePendingUnlock: isMemory11
            && allCoreMemoriesComplete
            && !finalMemoryUnlocked
            && sequenceStarted
            && !sequenceCompleted,
        canStartUnlock: isMemory11
            && allCoreMemoriesComplete
            && !finalMemoryUnlocked
            && !sequenceStarted,
        completionCount,
        finalMemoryUnlocked,
        isMemory11,
        sequenceCompleted,
        sequenceStarted,
    };
};

const startFinalUnlockFromMemory11Exit = (trackId, { launch = false, replace = false } = {}) => {
    const exitState = getFinalUnlockExitState(trackId);

    if (!exitState.canStartUnlock && !exitState.canResumePendingUnlock) {
        return false;
    }

    const unlockStarted = exitState.canResumePendingUnlock || beginFinalUnlockSequence();

    if (!unlockStarted) {
        return false;
    }

    if (launch) {
        launchFinalUnlockCelebration({ replace });
    }

    return true;
};

const openFinalUnlockSequence = ({ requireBegin = true, replace = false } = {}) => {
    if (requireBegin && !beginFinalUnlockSequence()) {
        return false;
    }

    launchFinalUnlockCelebration({ replace });
    return true;
};

const renderLockedFinalMemory = () => {
    document.title = "One Last Memory \u2022 For Ashika";
    document.body.dataset.trackTheme = "peach";
    document.body.dataset.memoryTheme = "golden-light";
    page?.classList.add("is-final-memory-waiting");

    if (subtitle) {
        subtitle.textContent = "One Last Memory";
    }

    if (backLink) {
        backLink.href = "../../scanner.html";
        backLink.textContent = "Return to Scanner";
        backLink.setAttribute("aria-label", "Return to the memory scanner");
    }

    const card = document.createElement("article");
    card.className = "final-memory-waiting-card glass-card";
    card.setAttribute("aria-labelledby", "final-memory-waiting-title");
    card.innerHTML = `
        <span class="final-memory-waiting-mark" aria-hidden="true"></span>
        <p class="caption text-accent">One last memory</p>
        <h1 id="final-memory-waiting-title" class="heading-2 text-balance">This memory is waiting for the right moment.</h1>
        <p class="body-large text-muted">Keep opening the memories in your magazine. When the journey is ready, this page will softly unlock.</p>
        <a class="button button-secondary" href="../../scanner.html">Return to Scanner</a>
    `;

    playerHost?.replaceChildren(card);
    setStatus("");
};

const configureProgression = (trackId, player, openedFromScanner) => {
    const id = Number(trackId);

    if (!Number.isInteger(id)) {
        return;
    }

    if (id >= 1 && id <= finalMemoryId) {
        try {
            markMemoryUnlocked(id, {
                source: openedFromScanner ? "scanner" : (id === finalMemoryId ? "final-unlock" : "route"),
            });
        } catch {
            // The memory should remain playable if localStorage is unavailable.
        }
    }

    let playbackTracked = false;

    player.addEventListener("memory-player:play", () => {
        if (playbackTracked) {
            return;
        }

        playbackTracked = true;
        try {
            markMemoryCompleted(id, {
                source: openedFromScanner ? "scanner-playback" : "playback",
            });
        } catch {
            // Playback should not be interrupted if progress storage fails.
        }

        if (id === finalMemoryId) {
            markDarkArchiveReady();
        }
    });

    if (id === 11) {
        backLink?.addEventListener("click", (event) => {
            const unlockStarted = startFinalUnlockFromMemory11Exit(id, { launch: true });

            if (!unlockStarted) {
                return;
            }

            event.preventDefault();
        });

        window.addEventListener("pagehide", () => {
            startFinalUnlockFromMemory11Exit(id);
        });

        window.addEventListener("beforeunload", () => {
            startFinalUnlockFromMemory11Exit(id);
        });
    }
};

const consumeFinalAutoPlay = (trackId) => {
    try {
        const storedValue = sessionStorage.getItem(finalAutoPlayKey);

        if (!storedValue) {
            return false;
        }

        sessionStorage.removeItem(finalAutoPlayKey);

        const unlock = JSON.parse(storedValue);
        const isCurrentTrack = String(unlock.trackId) === String(trackId);
        const isFreshUnlock = Date.now() - Number(unlock.createdAt) <= scannerUnlockMaxAge;

        return isCurrentTrack && isFreshUnlock;
    } catch {
        return false;
    }
};

const playFinalMemoryAutomatically = (player) => {
    const audio = player.querySelector("[data-music-player-audio]");

    audio?.play().catch(() => {
        setStatus("Tap play to begin the final memory.");
    });
};

const loadTrackPage = async () => {
    const trackId = page?.dataset.trackId;

    if (!trackId || !playerHost) {
        return;
    }

    if (Number(trackId) !== finalMemoryId && shouldResumeFinalCelebration()) {
        openFinalUnlockSequence({ requireBegin: false });
        return;
    }

    if (Number(trackId) === finalMemoryId && shouldGateFinalMemory()) {
        renderLockedFinalMemory();
        return;
    }

    const shouldPlayDiscoveryArrival = consumeFreshSessionTrack(memoryDiscoveryKey, trackId);
    const openedFromScanner = consumeFreshSessionTrack(scannerUnlockKey, trackId);
    const shouldAutoPlayFinalMemory = Number(trackId) === finalMemoryId && consumeFinalAutoPlay(trackId);
    page?.classList.toggle("is-discovery-arriving", shouldPlayDiscoveryArrival);
    configureBackNavigation(openedFromScanner);

    try {
        const [track, response] = await Promise.all([
            getTrackById(trackId),
            fetch(new URL("../components/audio-player.html", import.meta.url)),
        ]);

        if (!track || !response.ok) {
            throw new Error("Unable to load this track.");
        }

        const template = document.createElement("template");
        template.innerHTML = await response.text();
        const player = template.content.querySelector("[data-music-player]");

        if (!player) {
            throw new Error("Music player component is unavailable.");
        }

        player.dataset.trackId = String(track.id);
        playerHost.replaceChildren(player);
        configureProgression(trackId, player, openedFromScanner);

        document.title = `${track.title} \u2022 For Ashika`;
        document.body.dataset.trackTheme = track.theme;
        document.body.dataset.memoryTheme = track.memoryTheme;

        if (subtitle) {
            subtitle.textContent = formatTrackType(track.type);
        }

        setStatus("");
        await initMusicPlayer(player);

        if (shouldPlayDiscoveryArrival || (Number(trackId) === finalMemoryId && isFinalUnlocked())) {
            playDiscoveryArrival(player);
        }

        if (shouldAutoPlayFinalMemory) {
            window.setTimeout(() => playFinalMemoryAutomatically(player), prefersReducedMotion ? 0 : 420);
        }

    } catch (error) {
        setStatus("This track could not be loaded. Please try again.");
        console.error(error);
    }
};

loadTrackPage();
