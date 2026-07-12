import { getAssetUrl, getTrackById } from "./tracks.js";
import { initMemoryCompanion } from "./memory-companions.js";

const playerState = new WeakMap();
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const siteTitle = "For Ashika";
const aboutPlaceholder = "Placeholder: write the story, feeling, and meaning behind this memory here.";
const creditLabels = {
    originalSinger: "Original Singer",
    composer: "Composer",
    lyricist: "Lyricist",
    filmAlbum: "Film / Album",
    year: "Year",
    genre: "Genre",
};
const returnTitle = "\u2764\ufe0f Come back... your memory is still playing.";
const waitingTitle = `\ud83c\udf38 Waiting for you... \u2022 ${siteTitle}`;
let titleTimer = 0;
let activeTitleState = null;

const formatTime = (seconds) => {
    const safeSeconds = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
    const minutes = Math.floor(safeSeconds / 60);
    const remainingSeconds = Math.floor(safeSeconds % 60);

    return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
};

const formatDuration = (seconds) => `PT${Math.max(0, Math.floor(seconds))}S`;

const getNormalTitle = (track) => `${track.title} \u2022 ${siteTitle}`;

const isInteractiveTarget = (target) => Boolean(target?.closest?.("button, a, input, textarea, select, [role='button']"));

const getSafeIdPart = (value) => String(value).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const clearTitleTimer = () => {
    window.clearTimeout(titleTimer);
    titleTimer = 0;
};

const updateTabTitle = () => {
    clearTitleTimer();

    if (!activeTitleState?.isPlaying) {
        document.title = activeTitleState?.normalTitle ?? document.title;
        return;
    }

    if (document.hidden) {
        document.title = waitingTitle;
        titleTimer = window.setTimeout(() => {
            if (document.hidden && activeTitleState?.isPlaying) {
                document.title = returnTitle;
            }
        }, 5200);
        return;
    }

    document.title = `\ud83c\udfb5 ${activeTitleState.trackTitle} \u2022 ${siteTitle}`;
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

    player.style.setProperty("--player-progress", `${percent}%`);
    player.style.setProperty("--player-progress-ratio", String(percent / 100));
    state.seek.value = String(currentTime);
    state.progress.style.transform = `scaleX(${percent / 100})`;
    state.handle.style.setProperty("--player-progress", `${percent}%`);

    if (state.currentTime.textContent !== displayTime) {
        state.currentTime.textContent = displayTime;
        state.currentTime.dateTime = machineTime;
    }
};

const setStatus = (player, message) => {
    const state = playerState.get(player);

    if (state?.status && state.status.textContent !== message) {
        state.status.textContent = message;
    }
};

const setLoading = (player, isLoading) => {
    player.classList.toggle("is-loading", isLoading);
    player.setAttribute("aria-busy", String(isLoading));
};

const setBuffering = (player, isBuffering) => {
    player.classList.toggle("is-buffering", isBuffering);
    setStatus(player, isBuffering ? "Buffering memory audio." : "");
};

const dispatchPlayerEvent = (player, eventName) => {
    player.dispatchEvent(new CustomEvent(eventName));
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
        if (!player.classList.contains("is-seeking")) {
            setProgress(player, state.audio.currentTime);
        }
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
    player.classList.remove("is-buffering");
    dispatchPlayerEvent(player, isPlaying ? "memory-player:play" : "memory-player:pause");
    state.toggle.setAttribute("aria-label", isPlaying ? "Pause" : "Play");
    state.toggle.setAttribute("aria-pressed", String(isPlaying));
    activeTitleState = {
        isPlaying,
        normalTitle: state.normalTitle,
        trackTitle: state.track.title,
    };
    updateTabTitle();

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
    const uniqueId = getSafeIdPart(track.id || player.dataset.trackId || Date.now());
    const title = player.querySelector("[data-music-player-title]");
    const seek = player.querySelector("[data-music-player-seek]");
    const seekLabel = player.querySelector(".music-player-seek label");
    const panelTitle = player.querySelector("[data-song-panel-title]");

    title.id = `music-player-title-${uniqueId}`;
    title.textContent = track.title;
    player.setAttribute("aria-labelledby", title.id);

    if (seek && seekLabel) {
        seek.id = `music-player-seek-${uniqueId}`;
        seekLabel.htmlFor = seek.id;
    }

    if (panelTitle) {
        panelTitle.id = `song-panel-title-${uniqueId}`;
        player.querySelector("[data-song-panel]")?.setAttribute("aria-labelledby", panelTitle.id);
    }

    player.querySelector("[data-music-player-artist]").textContent = track.artist;

    const artwork = player.querySelector("[data-music-player-artwork]");
    artwork.src = getAssetUrl(track.coverImage);
    artwork.alt = `${track.title} cover artwork`;

    const audio = player.querySelector("[data-music-player-audio]");
    audio.src = getAssetUrl(track.audioFile);

    return { audio, track };
};

const createPanelParagraph = (text) => {
    const paragraph = document.createElement("p");
    paragraph.className = "song-panel-copy";
    paragraph.textContent = text;
    return paragraph;
};

const createCreditsList = (credits = {}) => {
    const list = document.createElement("dl");
    list.className = "song-credits-list";

    Object.entries(creditLabels).forEach(([key, label]) => {
        const row = document.createElement("div");
        const term = document.createElement("dt");
        const detail = document.createElement("dd");
        row.className = "song-credit-row";
        term.textContent = label;
        detail.textContent = credits[key] || "Placeholder";
        row.append(term, detail);
        list.append(row);
    });

    return list;
};

const renderSongPanel = (player, panelType) => {
    const state = playerState.get(player);

    if (!state?.panelTitle || !state.panelContent || !state.panelEyebrow) {
        return;
    }

    state.panelContent.replaceChildren();

    if (panelType === "credits") {
        state.panelEyebrow.textContent = "Memory details";
        state.panelTitle.textContent = "Credits";
        state.panelContent.append(createCreditsList(state.track.credits));
        return;
    }

    state.panelEyebrow.textContent = "Memory notes";
    state.panelTitle.textContent = "About this Memory";
    state.panelContent.append(createPanelParagraph(state.track.aboutSong || aboutPlaceholder));
};

const getPanelFocusableElements = (panel) => [
    ...panel.querySelectorAll("a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex='-1'])"),
];

const setPanelOpen = (player, open, panelType = "about") => {
    const state = playerState.get(player);

    if (!state?.songPanel || !state.songBackdrop) {
        return;
    }

    state.panelTriggers.forEach((trigger) => {
        trigger.setAttribute("aria-expanded", String(open && trigger.dataset.songPanelTrigger === panelType));
    });

    if (open) {
        renderSongPanel(player, panelType);
        state.songPanel.dataset.panelType = panelType;
        state.songPanel.hidden = false;
        state.songBackdrop.hidden = false;
        state.songPanel.setAttribute("aria-hidden", "false");
        state.songBackdrop.setAttribute("aria-hidden", "false");
    }

    window.requestAnimationFrame(() => {
        state.songPanel.classList.toggle("is-open", open);
        state.songBackdrop.classList.toggle("is-open", open);
    });

    if (open) {
        state.songClose?.focus();
    } else {
        window.setTimeout(() => {
            state.songPanel.hidden = true;
            state.songBackdrop.hidden = true;
            state.songPanel.setAttribute("aria-hidden", "true");
            state.songBackdrop.setAttribute("aria-hidden", "true");
            state.activePanelTrigger?.focus();
            state.activePanelTrigger = null;
        }, prefersReducedMotion ? 0 : 420);
    }
};

const configureSongPanels = (player) => {
    const state = playerState.get(player);

    if (!state?.panelTriggers.length) {
        return;
    }

    state.panelTriggers.forEach((trigger) => {
        trigger.addEventListener("click", () => {
            state.activePanelTrigger = trigger;
            setPanelOpen(player, true, trigger.dataset.songPanelTrigger);
        });
    });
    state.songClose?.addEventListener("click", () => setPanelOpen(player, false));
    state.songBackdrop?.addEventListener("click", () => setPanelOpen(player, false));

    let dragStartY = 0;
    let dragOffset = 0;
    let isDraggingPanel = false;

    state.songPanel?.addEventListener("pointerdown", (event) => {
        if (window.matchMedia("(min-width: 48rem)").matches || event.target.closest("button, a")) {
            return;
        }

        isDraggingPanel = true;
        dragStartY = event.clientY;
        dragOffset = 0;
        state.songPanel.setPointerCapture?.(event.pointerId);
        state.songPanel.classList.add("is-dragging");
    });

    state.songPanel?.addEventListener("pointermove", (event) => {
        if (!isDraggingPanel) {
            return;
        }

        dragOffset = Math.max(0, event.clientY - dragStartY);
        state.songPanel.style.setProperty("--song-panel-drag", `${dragOffset}px`);
    });

    const endPanelDrag = () => {
        if (!isDraggingPanel) {
            return;
        }

        isDraggingPanel = false;
        state.songPanel?.classList.remove("is-dragging");
        state.songPanel?.style.removeProperty("--song-panel-drag");

        if (dragOffset > 84) {
            setPanelOpen(player, false);
        }
    };

    state.songPanel?.addEventListener("pointerup", endPanelDrag);
    state.songPanel?.addEventListener("pointercancel", endPanelDrag);

    player.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            setPanelOpen(player, false);
            return;
        }

        if (event.key !== "Tab" || state.songPanel?.hidden) {
            return;
        }

        const focusableElements = getPanelFocusableElements(state.songPanel);
        const firstElement = focusableElements.at(0);
        const lastElement = focusableElements.at(-1);

        if (!firstElement || !lastElement) {
            return;
        }

        if (event.shiftKey && document.activeElement === firstElement) {
            event.preventDefault();
            lastElement.focus();
        } else if (!event.shiftKey && document.activeElement === lastElement) {
            event.preventDefault();
            firstElement.focus();
        }
    });
};

const setRepeat = (player, enabled) => {
    const state = playerState.get(player);

    if (!state?.repeat) {
        return;
    }

    state.audio.loop = enabled;
    player.classList.toggle("is-repeat-enabled", enabled);
    state.repeat.setAttribute("aria-pressed", String(enabled));
    state.repeat.setAttribute("aria-label", enabled ? "Repeat on" : "Repeat off");
    setStatus(player, enabled ? "Repeat is on." : "Repeat is off.");
};

const togglePlayback = (player) => {
    const state = playerState.get(player);

    if (!state) {
        return;
    }

    if (state.audio.paused) {
        state.audio.play().catch((error) => console.error("Unable to play track.", error));
    } else {
        state.audio.pause();
    }
};

const seekBy = (player, seconds) => {
    const state = playerState.get(player);

    if (!state) {
        return;
    }

    const duration = Number.isFinite(state.audio.duration) ? state.audio.duration : 0;
    const nextTime = Math.min(Math.max(state.audio.currentTime + seconds, 0), duration);
    state.audio.currentTime = nextTime;
    setProgress(player, nextTime);
};

export const initMusicPlayer = async (player) => {
    const toggle = player.querySelector("[data-music-player-toggle]");
    const repeat = player.querySelector("[data-music-player-repeat]");
    const seek = player.querySelector("[data-music-player-seek]");
    const progress = player.querySelector("[data-music-player-progress]");
    const handle = player.querySelector("[data-music-player-handle]");
    const currentTime = player.querySelector("[data-music-player-current]");
    const durationTime = player.querySelector("[data-music-player-duration]");
    const status = player.querySelector("[data-music-player-status]");
    const panelTriggers = [...player.querySelectorAll("[data-song-panel-trigger]")];
    const songPanel = player.querySelector("[data-song-panel]");
    const songBackdrop = player.querySelector("[data-song-panel-backdrop]");
    const songClose = player.querySelector("[data-song-panel-close]");
    const panelEyebrow = player.querySelector("[data-song-panel-eyebrow]");
    const panelTitle = player.querySelector("[data-song-panel-title]");
    const panelContent = player.querySelector("[data-song-panel-content]");

    if (!player.dataset.trackId || !toggle || !seek || !progress || !handle || !currentTime || !durationTime) {
        return;
    }

    if (player.dataset.musicPlayerInitialized === "true") {
        return;
    }

    player.dataset.musicPlayerInitialized = "true";

    try {
        const { audio, track } = await configureTrack(player);
        const normalTitle = getNormalTitle(track);

        playerState.set(player, {
            activePanelTrigger: null,
            audio,
            currentTime,
            durationTime,
            frameRequest: 0,
            handle,
            normalTitle,
            panelContent,
            panelEyebrow,
            panelTitle,
            panelTriggers,
            progress,
            repeat,
            seek,
            songBackdrop,
            songClose,
            songPanel,
            status,
            toggle,
            track,
        });
        toggle.setAttribute("aria-pressed", "false");
        repeat?.setAttribute("aria-pressed", "false");
        repeat?.setAttribute("aria-label", "Repeat off");
        configureSongPanels(player);
        setLoading(player, true);

        audio.addEventListener("loadedmetadata", () => {
            const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
            seek.max = String(duration);
            durationTime.textContent = formatTime(duration);
            durationTime.dateTime = formatDuration(duration);
            setProgress(player, audio.currentTime);
            setStatus(player, "Memory audio loaded.");
        });

        audio.addEventListener("canplay", () => {
            setLoading(player, false);
            setBuffering(player, false);
        });

        audio.addEventListener("waiting", () => setBuffering(player, true));
        audio.addEventListener("stalled", () => setBuffering(player, true));
        audio.addEventListener("playing", () => setBuffering(player, false));
        audio.addEventListener("error", () => {
            setLoading(player, false);
            setBuffering(player, false);
            setStatus(player, "This memory audio could not load.");
        });

        audio.addEventListener("timeupdate", () => {
            if (audio.paused && !player.classList.contains("is-seeking")) {
                setProgress(player, audio.currentTime);
            }
        });
        audio.addEventListener("play", () => setPlaying(player, true));
        audio.addEventListener("pause", () => {
            if (!audio.ended) {
                setPlaying(player, false);
            }
        });
        audio.addEventListener("ended", () => {
            player.classList.remove("is-playing", "is-buffering");
            toggle.setAttribute("aria-label", "Play");
            toggle.setAttribute("aria-pressed", "false");
            dispatchPlayerEvent(player, "memory-player:ended");
            stopProgressLoop(player);
            setProgress(player, 0);
            activeTitleState = {
                isPlaying: false,
                normalTitle,
                trackTitle: track.title,
            };
            updateTabTitle();
        });
        audio.addEventListener("seeking", () => player.classList.add("is-seeking"));
        audio.addEventListener("seeked", () => player.classList.remove("is-seeking"));
        audio.load();
        initMemoryCompanion(player, track);

        window.requestAnimationFrame(() => {
            player.classList.add("is-ready");
        });

        toggle.addEventListener("click", () => togglePlayback(player));
        repeat?.addEventListener("click", () => setRepeat(player, !audio.loop));

        seek.addEventListener("input", () => {
            const nextTime = Number.parseFloat(seek.value) || 0;
            setProgress(player, nextTime);
        });

        seek.addEventListener("change", () => {
            audio.currentTime = Number.parseFloat(seek.value) || 0;
        });

        seek.addEventListener("pointerdown", () => player.classList.add("is-seeking"));
        seek.addEventListener("pointerup", () => {
            audio.currentTime = Number.parseFloat(seek.value) || 0;
            player.classList.remove("is-seeking");
        });
        seek.addEventListener("pointercancel", () => player.classList.remove("is-seeking"));
        seek.addEventListener("lostpointercapture", () => player.classList.remove("is-seeking"));
        seek.addEventListener("keydown", (event) => {
            if (event.key === "Home") {
                event.preventDefault();
                audio.currentTime = 0;
                setProgress(player, 0);
            } else if (event.key === "End") {
                event.preventDefault();
                const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
                audio.currentTime = duration;
                setProgress(player, duration);
            }
        });

        player.addEventListener("keydown", (event) => {
            if (isInteractiveTarget(event.target) || ![" ", "k", "K", "ArrowLeft", "ArrowRight"].includes(event.key)) {
                return;
            }

            event.preventDefault();

            if (event.key === "ArrowLeft") {
                seekBy(player, -5);
            } else if (event.key === "ArrowRight") {
                seekBy(player, 5);
            } else {
                togglePlayback(player);
            }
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

document.addEventListener("visibilitychange", updateTabTitle);
