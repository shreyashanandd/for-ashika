import { initMusicPlayer } from "../js/audio.js";
import { getTrackById } from "../js/tracks.js";

const page = document.querySelector("[data-track-page]");
const playerHost = document.querySelector("[data-track-player-host]");
const status = document.querySelector("[data-track-page-status]");
const subtitle = document.querySelector("[data-track-page-subtitle]");
const backLink = document.querySelector(".track-page-back");
const scannerUnlockKey = "forAshika:scannerUnlock";
const scannerUnlockMaxAge = 5 * 60 * 1000;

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

const configureBackNavigation = (trackId) => {
    if (!backLink || !wasOpenedFromScanner(trackId)) {
        return;
    }

    backLink.href = "../../scanner.html";
    backLink.textContent = "Scan Another Memory";
    backLink.setAttribute("aria-label", "Scan another memory");
};

const loadTrackPage = async () => {
    const trackId = page?.dataset.trackId;

    if (!trackId || !playerHost) {
        return;
    }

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

        document.title = `${track.title} | For Ashika`;
        document.body.dataset.trackTheme = track.theme;

        if (subtitle) {
            subtitle.textContent = formatTrackType(track.type);
        }

        setStatus("");
        await initMusicPlayer(player);
    } catch (error) {
        setStatus("This track could not be loaded. Please try again.");
        console.error(error);
    }
};

loadTrackPage();
