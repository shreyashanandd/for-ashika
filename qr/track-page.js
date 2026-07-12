import { initMusicPlayer } from "../js/audio.js";
import {
    markCoreMemoriesComplete,
    markDarkArchiveReady,
    progressionRoutes,
    saveUnlockedMemory,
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
const scannerUnlockMaxAge = 5 * 60 * 1000;
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const formatTrackType = (type) => `${type.charAt(0).toUpperCase()}${type.slice(1)}`;

const setStatus = (message) => {
    if (status) {
        status.textContent = message;
    }
};

const wasOpenedFromScanner = (trackId) => {
    try {
        const storedUnlock = sessionStorage.getItem(scannerUnlockKey);

        if (!storedUnlock) {
            return false;
        }

        sessionStorage.removeItem(scannerUnlockKey);

        const unlock = JSON.parse(storedUnlock);
        const isCurrentTrack = String(unlock.trackId) === String(trackId);
        const isFreshUnlock = Date.now() - Number(unlock.createdAt) <= scannerUnlockMaxAge;

        return isCurrentTrack && isFreshUnlock;
    } catch {
        return false;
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

const configureBackNavigation = (trackId) => {
    if (!backLink || !wasOpenedFromScanner(trackId)) {
        return;
    }

    backLink.href = "../../scanner.html";
    backLink.textContent = "Scan Another Memory";
    backLink.setAttribute("aria-label", "Scan another memory");
};

const configureProgression = (trackId, player) => {
    const id = Number(trackId);

    if (!Number.isInteger(id)) {
        return;
    }

    if (id >= 1 && id <= 11) {
        try {
            saveUnlockedMemory(id);
        } catch {
            // Playback should remain available if storage is unavailable.
        }
    }

    player.addEventListener("memory-player:ended", () => {
        if (id === 11) {
            markCoreMemoriesComplete();
            window.setTimeout(() => {
                window.location.assign(progressionRoutes.celebration);
            }, 700);
        }

        if (id === 12) {
            try {
                saveUnlockedMemory(id);
                markDarkArchiveReady();
            } catch {
                // The final song should still complete even without storage.
            }
        }
    });
};

const loadTrackPage = async () => {
    const trackId = page?.dataset.trackId;

    if (!trackId || !playerHost) {
        return;
    }

    if (Number(trackId) === 12 && shouldGateFinalMemory()) {
        window.location.replace(progressionRoutes.celebration);
        return;
    }

    const shouldPlayDiscoveryArrival = consumeFreshSessionTrack(memoryDiscoveryKey, trackId);
    page?.classList.toggle("is-discovery-arriving", shouldPlayDiscoveryArrival);
    configureBackNavigation(trackId);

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
        configureProgression(trackId, player);

        document.title = `${track.title} \u2022 For Ashika`;
        document.body.dataset.trackTheme = track.theme;
        document.body.dataset.memoryTheme = track.memoryTheme;

        if (subtitle) {
            subtitle.textContent = formatTrackType(track.type);
        }

        setStatus("");
        await initMusicPlayer(player);

        if (shouldPlayDiscoveryArrival) {
            playDiscoveryArrival(player);
        }
    } catch (error) {
        setStatus("This track could not be loaded. Please try again.");
        console.error(error);
    }
};

loadTrackPage();
