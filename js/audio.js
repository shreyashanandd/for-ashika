import { getAssetUrl, getTrackById } from "./tracks.js";

const playerState = new WeakMap();

const formatTime = (seconds) => {
    const safeSeconds = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
    const minutes = Math.floor(safeSeconds / 60);
    const remainingSeconds = Math.floor(safeSeconds % 60);

    return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
};

const formatDuration = (seconds) => `PT${Math.max(0, Math.floor(seconds))}S`;

const setProgress = (player, seconds) => {
    const state = playerState.get(player);

    if (!state) {
        return;
    }

    const duration = Number.isFinite(state.audio.duration) ? state.audio.duration : 0;
    const currentTime = Math.min(Math.max(seconds, 0), duration);
    const percent = duration > 0 ? (currentTime / duration) * 100 : 0;

    state.seek.value = String(currentTime);
    state.progress.style.width = `${percent}%`;
    state.handle.style.left = `${percent}%`;
    state.currentTime.textContent = formatTime(currentTime);
    state.currentTime.dateTime = formatDuration(currentTime);
};

const setPlaying = (player, isPlaying) => {
    const state = playerState.get(player);

    if (!state) {
        return;
    }

    player.classList.toggle("is-playing", isPlaying);
    state.toggle.setAttribute("aria-label", isPlaying ? "Pause" : "Play");
    state.toggle.setAttribute("aria-pressed", String(isPlaying));
};

const configureTrack = async (player) => {
    const track = await getTrackById(player.dataset.trackId);

    if (!track) {
        throw new Error(`Track ${player.dataset.trackId} was not found.`);
    }

    player.dataset.theme = track.theme;
    player.querySelector("[data-music-player-title]").textContent = track.title;
    player.querySelector("[data-music-player-artist]").textContent = track.artist;

    const artwork = player.querySelector("[data-music-player-artwork]");
    artwork.src = getAssetUrl(track.coverImage);

    const audio = player.querySelector("[data-music-player-audio]");
    audio.src = getAssetUrl(track.audioFile);

    return audio;
};

export const initMusicPlayer = async (player) => {
    const toggle = player.querySelector("[data-music-player-toggle]");
    const seek = player.querySelector("[data-music-player-seek]");
    const progress = player.querySelector("[data-music-player-progress]");
    const handle = player.querySelector("[data-music-player-handle]");
    const currentTime = player.querySelector("[data-music-player-current]");
    const durationTime = player.querySelector("[data-music-player-duration]");

    if (!player.dataset.trackId || !toggle || !seek || !progress || !handle || !currentTime || !durationTime) {
        return;
    }

    if (player.dataset.musicPlayerInitialized === "true") {
        return;
    }

    player.dataset.musicPlayerInitialized = "true";

    try {
        const audio = await configureTrack(player);

        playerState.set(player, { audio, currentTime, durationTime, handle, progress, seek, toggle });
        toggle.setAttribute("aria-pressed", "false");

        audio.addEventListener("loadedmetadata", () => {
            const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
            seek.max = String(duration);
            durationTime.textContent = formatTime(duration);
            durationTime.dateTime = formatDuration(duration);
            setProgress(player, audio.currentTime);
        });

        audio.addEventListener("timeupdate", () => setProgress(player, audio.currentTime));
        audio.addEventListener("play", () => setPlaying(player, true));
        audio.addEventListener("pause", () => setPlaying(player, false));
        audio.addEventListener("ended", () => setProgress(player, 0));
        audio.load();

        toggle.addEventListener("click", () => {
            if (audio.paused) {
                audio.play().catch((error) => console.error("Unable to play track.", error));
            } else {
                audio.pause();
            }
        });

        seek.addEventListener("input", () => {
            audio.currentTime = Number.parseFloat(seek.value) || 0;
        });
    } catch (error) {
        player.hidden = true;
        console.error(error);
    }
};

export const initMusicPlayers = (root = document) => {
    root.querySelectorAll("[data-music-player]").forEach((player) => {
        initMusicPlayer(player);
    });
};

initMusicPlayers();
