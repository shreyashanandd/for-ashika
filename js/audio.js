import { getAssetUrl, getTrackById } from "./tracks.js";

const playerState = new WeakMap();
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const formatTime = (seconds) => {
    const safeSeconds = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
    const minutes = Math.floor(safeSeconds / 60);
    const remainingSeconds = Math.floor(safeSeconds % 60);

    return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
};

const formatDuration = (seconds) => `PT${Math.max(0, Math.floor(seconds))}S`;

const parseLrcTime = (minutes, seconds) => (Number(minutes) * 60) + Number(seconds);

const parseLrc = (text) => text
    .split(/\r?\n/)
    .flatMap((line) => {
        const timestamps = [...line.matchAll(/\[(\d{1,2}):(\d{2}(?:\.\d{1,3})?)\]/g)];
        const lyric = line.replace(/\[[^\]]+\]/g, "").trim();

        if (!timestamps.length || !lyric) {
            return [];
        }

        return timestamps.map((match) => ({
            time: parseLrcTime(match[1], match[2]),
            text: lyric,
        }));
    })
    .sort((a, b) => a.time - b.time);

const getLyricsUrl = (track) => {
    if (track.lyricsFile) {
        return getAssetUrl(track.lyricsFile);
    }

    return getAssetUrl(`assets/lyrics/${track.id}.lrc`);
};

const fetchLyrics = async (track) => {
    try {
        const response = await fetch(getLyricsUrl(track), { cache: "force-cache" });

        if (!response.ok) {
            return [];
        }

        return parseLrc(await response.text());
    } catch {
        return [];
    }
};

const renderLyrics = (player, lyrics) => {
    const state = playerState.get(player);

    if (!state?.lyricsComponent || !state.lyricsList || !lyrics.length) {
        player.classList.add("has-no-lyrics");
        return;
    }

    state.lyricsList.replaceChildren(...lyrics.map((line, index) => {
        const item = document.createElement("p");
        item.className = "lyrics-line";
        item.dataset.lyricIndex = String(index);
        item.textContent = line.text;
        return item;
    }));

    state.lyrics = lyrics;
    state.lyricNodes = [...state.lyricsList.querySelectorAll(".lyrics-line")];
    state.lyricsComponent.hidden = false;
    player.classList.add("has-lyrics");
};

const updateLyrics = (player, seconds) => {
    const state = playerState.get(player);

    if (!state?.lyrics.length) {
        return;
    }

    let activeIndex = -1;

    for (let index = 0; index < state.lyrics.length; index += 1) {
        if (seconds + 0.12 >= state.lyrics[index].time) {
            activeIndex = index;
        } else {
            break;
        }
    }

    if (activeIndex < 0 || activeIndex === state.activeLyricIndex) {
        return;
    }

    state.lyricNodes[state.activeLyricIndex]?.classList.remove("is-active");
    const activeNode = state.lyricNodes[activeIndex];
    activeNode?.classList.add("is-active");
    state.activeLyricIndex = activeIndex;

    activeNode?.scrollIntoView({
        block: "center",
        behavior: prefersReducedMotion ? "auto" : "smooth",
    });
};

const setProgress = (player, seconds) => {
    const state = playerState.get(player);

    if (!state) {
        return;
    }

    const duration = Number.isFinite(state.audio.duration) ? state.audio.duration : 0;
    const currentTime = Math.min(Math.max(seconds, 0), duration);
    const percent = duration > 0 ? (currentTime / duration) * 100 : 0;

    const displayTime = formatTime(currentTime);
    const machineTime = formatDuration(currentTime);

    state.seek.value = String(currentTime);
    state.progress.style.transform = `scaleX(${percent / 100})`;
    state.handle.style.setProperty("--player-progress", `${percent}%`);
    updateLyrics(player, currentTime);

    if (state.currentTime.textContent !== displayTime) {
        state.currentTime.textContent = displayTime;
        state.currentTime.dateTime = machineTime;
    }
};

const stopProgressLoop = (player) => {
    const state = playerState.get(player);

    if (state?.frameRequest) {
        window.cancelAnimationFrame(state.frameRequest);
        state.frameRequest = 0;
    }
};

const startProgressLoop = (player) => {
    const state = playerState.get(player);

    if (!state || state.frameRequest) {
        return;
    }

    const update = () => {
        setProgress(player, state.audio.currentTime);
        state.frameRequest = state.audio.paused
            ? 0
            : window.requestAnimationFrame(update);
    };

    state.frameRequest = window.requestAnimationFrame(update);
};

const setPlaying = (player, isPlaying) => {
    const state = playerState.get(player);

    if (!state) {
        return;
    }

    player.classList.toggle("is-playing", isPlaying);
    state.toggle.setAttribute("aria-label", isPlaying ? "Pause" : "Play");
    state.toggle.setAttribute("aria-pressed", String(isPlaying));

    if (isPlaying) {
        startProgressLoop(player);
    } else {
        stopProgressLoop(player);
        setProgress(player, state.audio.currentTime);
    }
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

    return { audio, track };
};

const setPanelOpen = (player, open) => {
    const state = playerState.get(player);

    if (!state?.memoryPanel || !state.memoryBackdrop || !state.memoryToggle) {
        return;
    }

    state.memoryToggle.setAttribute("aria-expanded", String(open));

    if (open) {
        state.memoryPanel.hidden = false;
        state.memoryBackdrop.hidden = false;
    }

    window.requestAnimationFrame(() => {
        state.memoryPanel.classList.toggle("is-open", open);
        state.memoryBackdrop.classList.toggle("is-open", open);
    });

    if (open) {
        state.memoryClose?.focus();
    } else {
        window.setTimeout(() => {
            state.memoryPanel.hidden = true;
            state.memoryBackdrop.hidden = true;
            state.memoryToggle.focus();
        }, prefersReducedMotion ? 0 : 420);
    }
};

const configureMemoryPanel = (player, track) => {
    const state = playerState.get(player);

    if (!state?.memoryToggle) {
        return;
    }

    if (state.memoryCopy && track.memoryAbout) {
        state.memoryCopy.textContent = track.memoryAbout;
    }

    state.memoryToggle.addEventListener("click", () => setPanelOpen(player, true));
    state.memoryClose?.addEventListener("click", () => setPanelOpen(player, false));
    state.memoryBackdrop?.addEventListener("click", () => setPanelOpen(player, false));

    player.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            setPanelOpen(player, false);
        }
    });
};

export const initMusicPlayer = async (player) => {
    const toggle = player.querySelector("[data-music-player-toggle]");
    const seek = player.querySelector("[data-music-player-seek]");
    const progress = player.querySelector("[data-music-player-progress]");
    const handle = player.querySelector("[data-music-player-handle]");
    const currentTime = player.querySelector("[data-music-player-current]");
    const durationTime = player.querySelector("[data-music-player-duration]");
    const lyricsComponent = player.querySelector("[data-lyrics-component]");
    const lyricsList = player.querySelector("[data-lyrics-list]");
    const memoryToggle = player.querySelector("[data-memory-about-toggle]");
    const memoryPanel = player.querySelector("[data-memory-panel]");
    const memoryBackdrop = player.querySelector("[data-memory-panel-backdrop]");
    const memoryClose = player.querySelector("[data-memory-panel-close]");
    const memoryCopy = player.querySelector("[data-memory-panel-copy]");

    if (!player.dataset.trackId || !toggle || !seek || !progress || !handle || !currentTime || !durationTime) {
        return;
    }

    if (player.dataset.musicPlayerInitialized === "true") {
        return;
    }

    player.dataset.musicPlayerInitialized = "true";

    try {
        const { audio, track } = await configureTrack(player);

        playerState.set(player, {
            activeLyricIndex: -1,
            audio,
            currentTime,
            durationTime,
            frameRequest: 0,
            handle,
            lyricNodes: [],
            lyrics: [],
            lyricsComponent,
            lyricsList,
            memoryBackdrop,
            memoryClose,
            memoryCopy,
            memoryPanel,
            memoryToggle,
            progress,
            seek,
            toggle,
        });
        toggle.setAttribute("aria-pressed", "false");
        configureMemoryPanel(player, track);

        fetchLyrics(track).then((lyrics) => {
            renderLyrics(player, lyrics);
            setProgress(player, audio.currentTime);
        });

        audio.addEventListener("loadedmetadata", () => {
            const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
            seek.max = String(duration);
            durationTime.textContent = formatTime(duration);
            durationTime.dateTime = formatDuration(duration);
            setProgress(player, audio.currentTime);
        });

        audio.addEventListener("timeupdate", () => {
            if (audio.paused) {
                setProgress(player, audio.currentTime);
            }
        });
        audio.addEventListener("play", () => setPlaying(player, true));
        audio.addEventListener("pause", () => setPlaying(player, false));
        audio.addEventListener("ended", () => {
            stopProgressLoop(player);
            setProgress(player, 0);
        });
        audio.addEventListener("seeking", () => player.classList.add("is-seeking"));
        audio.addEventListener("seeked", () => player.classList.remove("is-seeking"));
        audio.load();

        window.requestAnimationFrame(() => {
            player.classList.add("is-ready");
        });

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

        seek.addEventListener("pointerdown", () => player.classList.add("is-seeking"));
        seek.addEventListener("pointerup", () => player.classList.remove("is-seeking"));
        seek.addEventListener("pointercancel", () => player.classList.remove("is-seeking"));
        seek.addEventListener("lostpointercapture", () => player.classList.remove("is-seeking"));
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
