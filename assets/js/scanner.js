import {
    areCoreMemoriesComplete,
    getCompletionCount,
    getProgress,
    isFinalGiftUnlocked,
    markMemoryUnlocked,
    progressStorageKey,
    progressionRoutes,
} from "../../js/progression.js";
import { getTrackById } from "../../js/tracks.js";

const cameraButton = document.querySelector("[data-camera-button]");
const scannerFrame = document.querySelector(".scanner-frame");
const video = document.querySelector("[data-scanner-video]");
const loadingOverlay = document.querySelector("[data-scanner-loading]");
const successOverlay = document.querySelector("[data-scanner-success]");
const errorOverlay = document.querySelector("[data-scanner-error]");
const invalidOverlay = document.querySelector("[data-scanner-invalid]");
const invalidText = document.querySelector("[data-scanner-invalid-text]");
const retryButton = document.querySelector("[data-scanner-retry]");
const errorTitle = document.querySelector("[data-scanner-error-title]");
const errorMessage = document.querySelector("[data-scanner-error-msg]");
const cameraStatus = document.querySelector("[data-camera-status]");
const eyebrow = document.querySelector(".scanner-eyebrow");
const intro = document.querySelector(".scanner-intro");
const progressTitle = document.querySelector("#scanner-progress-title");
const unlockedCount = document.querySelector("[data-unlocked-count]");
const progressCard = document.querySelector(".scanner-progress");

const canvas = document.createElement("canvas");
const canvasContext = canvas.getContext("2d", { willReadFrequently: true });
const originalEyebrow = eyebrow?.textContent ?? "A little magic is waiting";
const originalIntro = intro?.textContent ?? "Scan the QR codes inside your magazine to unlock them.";
const scannerUnlockKey = "forAshika:scannerUnlock";
const memoryDiscoveryKey = "forAshika:memoryDiscovery";
const totalRequiredMemories = 11;
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const shouldResumeFinalCelebration = () => {
    const progress = getProgress();

    return Boolean(
        progress.finalUnlockSequenceStartedAt
        && !progress.finalUnlockSequenceCompletedAt
        && !progress.finalMemoryUnlocked
        && areCoreMemoriesComplete()
    );
};

const resumeFinalCelebrationIfPending = () => {
    if (!shouldResumeFinalCelebration()) {
        return false;
    }

    window.location.replace(progressionRoutes.celebrationFromRoot);
    return true;
};

let activeStream = null;
let frameRequest = 0;
let invalidTimer = 0;
let scanningActive = false;
let handlingScan = false;
let sessionId = 0;
let discoveryOverlay = null;

const setHidden = (element, hidden) => {
    if (element) {
        element.hidden = hidden;
    }
};

const setCameraStatus = (message) => {
    if (cameraStatus) {
        cameraStatus.textContent = message;
        cameraStatus.hidden = !message;
    }
};

const setButtonContent = (label, iconClass) => {
    if (!cameraButton) {
        return;
    }

    const icon = document.createElement("span");
    icon.className = iconClass;
    icon.setAttribute("aria-hidden", "true");
    cameraButton.replaceChildren(icon, document.createTextNode(label));
};

const updateCameraButton = (isScanning) => {
    if (!cameraButton) {
        return;
    }

    cameraButton.className = `button ${isScanning ? "button-secondary" : "button-primary"} scanner-camera-button`;
    cameraButton.disabled = false;
    setButtonContent(isScanning ? "Stop Scanning" : "Open Camera", isScanning ? "scanner-stop-icon" : "scanner-camera-icon");
};

const renderUnlockedProgress = () => {
    if (!unlockedCount) {
        return;
    }

    if (progressTitle) {
        progressTitle.textContent = "Completed Memories";
    }

    unlockedCount.textContent = `${getCompletionCount()} / ${totalRequiredMemories}`;
};

const playUnlockProgressAnimation = () => {
    if (!progressCard) {
        return;
    }

    progressCard.classList.remove("has-new-unlock");
    void progressCard.offsetWidth;
    progressCard.classList.add("has-new-unlock");
};

const parseQrData = (data) => {
    const cleaned = data.trim();
    const getRoute = (id) => id >= 1 && id <= 12 ? `qr/${id}/` : null;

    if (/^\d+$/.test(cleaned)) {
        return getRoute(Number.parseInt(cleaned, 10));
    }

    const namedTrack = cleaned.match(/^(?:track|chapter|memory)[-_ ]?(\d+)$/i);
    if (namedTrack) {
        return getRoute(Number.parseInt(namedTrack[1], 10));
    }

    const relativeTrack = cleaned.match(/^\/?qr\/(\d+)(?:\/|$)/i);
    if (relativeTrack) {
        return getRoute(Number.parseInt(relativeTrack[1], 10));
    }

    try {
        const url = new URL(cleaned);
        const supportedHost = url.hostname === "forashika.love"
            || url.hostname === "www.forashika.love"
            || url.origin === window.location.origin;
        const pathTrack = url.pathname.match(/^\/qr\/(\d+)(?:\/|$)/);

        return supportedHost && pathTrack
            ? getRoute(Number.parseInt(pathTrack[1], 10))
            : null;
    } catch {
        return null;
    }
};

const destinationUrl = (route) => new URL(route, window.location.href).href;

const getRouteTrackId = (route) => Number(route.match(/^qr\/(\d+)\//)?.[1]);

const getDiscoverySubtitle = (track) => track?.discoverySubtitle || "Every memory begins somewhere.";

const createDiscoveryOverlay = () => {
    if (discoveryOverlay) {
        return discoveryOverlay;
    }

    discoveryOverlay = document.createElement("section");
    discoveryOverlay.className = "memory-discovery";
    discoveryOverlay.hidden = true;
    discoveryOverlay.setAttribute("aria-live", "polite");
    discoveryOverlay.setAttribute("aria-label", "Memory unlocked");
    discoveryOverlay.innerHTML = `
        <div class="memory-discovery-bloom" aria-hidden="true"></div>
        <article class="memory-discovery-card glass-card">
            <span class="memory-discovery-icon" aria-hidden="true">\ud83c\udf19</span>
            <p class="caption memory-discovery-eyebrow">Memory Unlocked</p>
            <h2 class="memory-discovery-title" data-memory-discovery-title></h2>
            <p class="small text-muted memory-discovery-subtitle" data-memory-discovery-subtitle></p>
        </article>
    `;
    document.querySelector(".scanner-hub")?.append(discoveryOverlay);

    return discoveryOverlay;
};

const setDiscoveryContent = (track) => {
    const overlay = createDiscoveryOverlay();
    const title = overlay.querySelector("[data-memory-discovery-title]");
    const subtitle = overlay.querySelector("[data-memory-discovery-subtitle]");

    if (title) {
        title.textContent = track?.title ?? "A memory";
    }

    if (subtitle) {
        subtitle.textContent = getDiscoverySubtitle(track);
    }
};

const saveDiscoveryHandoff = (trackId) => {
    try {
        sessionStorage.setItem(scannerUnlockKey, JSON.stringify({
            trackId,
            createdAt: Date.now(),
        }));
        sessionStorage.setItem(memoryDiscoveryKey, JSON.stringify({
            trackId,
            createdAt: Date.now(),
        }));
    } catch {
        // Navigation still works if private browsing blocks session storage.
    }
};

const clearFrameRequest = () => {
    if (frameRequest) {
        window.cancelAnimationFrame(frameRequest);
        frameRequest = 0;
    }
};

const stopScanning = ({ restoreCopy = true } = {}) => {
    sessionId += 1;
    scanningActive = false;
    handlingScan = false;
    clearFrameRequest();
    window.clearTimeout(invalidTimer);

    activeStream?.getTracks().forEach((track) => track.stop());
    activeStream = null;

    if (video) {
        video.pause();
        video.srcObject = null;
        video.hidden = true;
    }

    scannerFrame?.classList.remove("is-scanning", "is-loading", "is-discovering");
    setHidden(loadingOverlay, true);
    updateCameraButton(false);

    if (restoreCopy) {
        if (eyebrow) {
            eyebrow.textContent = originalEyebrow;
        }

        if (intro) {
            intro.textContent = originalIntro;
        }

        setCameraStatus("");
    }
};

const showError = (title, message) => {
    stopScanning();
    scannerFrame?.classList.add("is-error");
    setHidden(errorOverlay, false);

    if (errorTitle) {
        errorTitle.textContent = title;
    }

    if (errorMessage) {
        errorMessage.textContent = message;
    }
};

const scheduleFrame = () => {
    if (scanningActive && !handlingScan && !frameRequest) {
        frameRequest = window.requestAnimationFrame(() => {
            frameRequest = 0;
            processFrame();
        });
    }
};

const showInvalidMemory = (message) => {
    handlingScan = true;
    scannerFrame?.classList.add("has-invalid-scan");
    setHidden(invalidOverlay, false);

    if (invalidText) {
        invalidText.textContent = message;
    }

    invalidTimer = window.setTimeout(() => {
        scannerFrame?.classList.remove("has-invalid-scan");
        setHidden(invalidOverlay, true);
        handlingScan = false;
        scheduleFrame();
    }, 1200);
};

const unlockMemory = async (route) => {
    handlingScan = true;
    const target = destinationUrl(route);
    const trackId = getRouteTrackId(route);
    const isFinalMemory = trackId === 12;
    const shouldOpenCelebration = isFinalMemory && !isFinalGiftUnlocked() && areCoreMemoriesComplete();
    const track = trackId ? await getTrackById(trackId).catch(() => null) : null;
    const overlay = createDiscoveryOverlay();

    stopScanning({ restoreCopy: false });
    scannerFrame?.classList.add("is-success", "is-discovering");
    setHidden(successOverlay, false);
    setDiscoveryContent(track);

    if (eyebrow) {
        eyebrow.textContent = "Memory unlocked!";
    }

    if (intro) {
        intro.textContent = "Opening this little piece of your story...";
    }

    setCameraStatus(shouldOpenCelebration ? "All memories found. Opening the gift." : "Memory found. Opening now.");
    if (cameraButton) {
        cameraButton.disabled = true;
    }

    if (trackId && !shouldOpenCelebration && (!isFinalMemory || isFinalGiftUnlocked())) {
        let isNewUnlock = false;

        try {
            isNewUnlock = markMemoryUnlocked(trackId, { source: "scanner" }).changed;
            renderUnlockedProgress();
            if (isNewUnlock) {
                playUnlockProgressAnimation();
            }
        } catch {
            renderUnlockedProgress();
        }

        saveDiscoveryHandoff(trackId);

        if (isNewUnlock) {
            setCameraStatus("New memory unlocked. Opening now.");
        }
    }

    const nextTarget = shouldOpenCelebration
        ? destinationUrl(progressionRoutes.celebrationFromRoot)
        : target;

    void fetch(nextTarget, { cache: "force-cache" }).catch(() => undefined);

    if (prefersReducedMotion) {
        window.location.assign(nextTarget);
        return;
    }

    window.setTimeout(() => {
        overlay.hidden = false;
        document.body.classList.add("is-memory-discovery-active");
        overlay.classList.add("is-card-visible");
    }, 260);

    window.setTimeout(() => {
        overlay.classList.add("is-blooming");
    }, 1360);

    window.setTimeout(() => {
        overlay.classList.add("is-navigating");
    }, 2180);

    window.setTimeout(() => {
        window.location.assign(nextTarget);
    }, 2460);
};

const processFrame = () => {
    if (!scanningActive || handlingScan || !video || !canvasContext) {
        return;
    }

    if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && video.videoWidth && video.videoHeight) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        canvasContext.drawImage(video, 0, 0, canvas.width, canvas.height);

        const imageData = canvasContext.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = window.jsQR?.(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: "dontInvert",
        });

        if (decoded) {
            const route = parseQrData(decoded.data);

            if (route) {
                const trackId = getRouteTrackId(route);

                if (trackId === 12 && !isFinalGiftUnlocked() && !areCoreMemoriesComplete()) {
                    showInvalidMemory("The final gift opens after the first eleven memories.");
                } else {
                    void unlockMemory(route);
                }
            } else {
                showInvalidMemory("Invalid memory. Keep scanning to find one from this magazine.");
            }

            return;
        }
    }

    scheduleFrame();
};

const handleCameraError = (error) => {
    const messages = {
        NotAllowedError: ["Camera Blocked", "Camera access was denied. Update the site permission in your browser settings, then try again."],
        PermissionDeniedError: ["Camera Blocked", "Camera access was denied. Update the site permission in your browser settings, then try again."],
        NotFoundError: ["No Camera Found", "We could not find a camera on this device. Try a mobile browser with a camera."],
        DevicesNotFoundError: ["No Camera Found", "We could not find a camera on this device. Try a mobile browser with a camera."],
        NotReadableError: ["Camera Busy", "Another app or browser tab is using your camera. Close it, then try again."],
        TrackStartError: ["Camera Busy", "Another app or browser tab is using your camera. Close it, then try again."],
    };
    const [title, message] = messages[error?.name] ?? ["Camera Offline", "We could not start the camera stream. Please try again in a moment."];

    console.error("Scanner camera error:", error);
    showError(title, message);
};

const startScanning = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
        showError("Scanner Unsupported", "This browser cannot open a camera. Try a current mobile browser to scan your magazine.");
        return;
    }

    if (!canvasContext) {
        showError("Scanner Unsupported", "This browser cannot prepare camera frames for QR decoding. Try a current mobile browser.");
        return;
    }

    if (typeof window.jsQR !== "function") {
        showError("Scanner Unavailable", "The offline QR decoder could not start. Please refresh and try again.");
        return;
    }

    const currentSession = ++sessionId;
    scannerFrame?.classList.remove("is-error", "is-success", "is-discovering", "has-invalid-scan");
    setHidden(errorOverlay, true);
    setHidden(successOverlay, true);
    setHidden(invalidOverlay, true);
    scannerFrame?.classList.add("is-loading");
    setHidden(loadingOverlay, false);
    updateCameraButton(true);
    setCameraStatus("Starting camera...");

    try {
        const stream = await navigator.mediaDevices.getUserMedia({
            video: {
                facingMode: { ideal: "environment" },
                width: { ideal: 640 },
                height: { ideal: 640 },
            },
            audio: false,
        });

        if (currentSession !== sessionId) {
            stream.getTracks().forEach((track) => track.stop());
            return;
        }

        activeStream = stream;
        video.srcObject = stream;
        video.hidden = false;
        await video.play();

        if (currentSession !== sessionId) {
            return;
        }

        scannerFrame?.classList.remove("is-loading");
        scannerFrame?.classList.add("is-scanning");
        setHidden(loadingOverlay, true);
        scanningActive = true;
        handlingScan = false;
        if (eyebrow) {
            eyebrow.textContent = "Scanning memory...";
        }

        if (intro) {
            intro.textContent = "Center your magazine QR code inside the frame.";
        }

        setCameraStatus("Scanning continuously. Point the frame at a magazine QR code.");
        scheduleFrame();
    } catch (error) {
        handleCameraError(error);
    }
};

cameraButton?.addEventListener("click", () => {
    if (scanningActive || scannerFrame?.classList.contains("is-loading")) {
        stopScanning();
    } else {
        startScanning();
    }
});

retryButton?.addEventListener("click", () => {
    scannerFrame?.classList.remove("is-error");
    setHidden(errorOverlay, true);
    startScanning();
});

window.addEventListener("storage", (event) => {
    if (event.key === progressStorageKey) {
        renderUnlockedProgress();
    }
});

if (!resumeFinalCelebrationIfPending()) {
    renderUnlockedProgress();
}

window.addEventListener("pageshow", resumeFinalCelebrationIfPending);

window.addEventListener("pagehide", () => stopScanning({ restoreCopy: false }));
