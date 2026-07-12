const storageVersion = 1;
export const progressStorageKey = "forAshika:memoryProgress:v1";

const legacyUnlockedMemoriesKey = "forAshika:unlockedMemories";
const legacyFinalGiftUnlockedKey = "forAshika:finalGiftUnlocked";
const legacyDarkArchiveReadyKey = "forAshika:darkArchiveReady";
const legacyCoreMemoriesCompleteKey = "forAshika:coreMemoriesComplete";

export const coreMemoryIds = Array.from({ length: 11 }, (_, index) => index + 1);
export const finalMemoryId = 12;

export const progressionRoutes = {
    celebration: "../../celebration.html",
    celebrationFromRoot: "celebration.html",
    finalMemory: "../../qr/12/",
    finalMemoryFromRoot: "qr/12/",
};

const createEmptyProgress = () => ({
    version: storageVersion,
    unlockedMemories: {},
    completedMemories: {},
    finalMemoryUnlocked: false,
    finalMemoryUnlockedAt: null,
    finalUnlockSequenceStartedAt: null,
    finalUnlockSequenceCompletedAt: null,
    darkArchiveReady: false,
    createdAt: null,
    updatedAt: null,
});

const now = () => new Date().toISOString();

const isValidMemoryId = (trackId) => {
    const id = Number(trackId);

    return Number.isInteger(id) && id >= 1 && id <= finalMemoryId;
};

const normalizeId = (trackId) => Number(trackId);

const uniqueSortedIds = (values) => [...new Set(values
    .map((id) => Number(id))
    .filter((id) => Number.isInteger(id) && id >= 1 && id <= finalMemoryId))]
    .sort((a, b) => a - b);

const normalizeMemoryMap = (value) => {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
        return {};
    }

    return Object.fromEntries(Object.entries(value)
        .filter(([id]) => isValidMemoryId(id))
        .map(([id, record]) => [
            String(normalizeId(id)),
            record && typeof record === "object" ? { ...record } : {},
        ]));
};

const readLegacyUnlockedMemories = () => {
    try {
        const value = JSON.parse(localStorage.getItem(legacyUnlockedMemoriesKey) ?? "[]");

        return Array.isArray(value) ? uniqueSortedIds(value) : [];
    } catch {
        return [];
    }
};

const readLegacyProgress = () => {
    const progress = createEmptyProgress();
    const legacyUnlockedAt = now();

    readLegacyUnlockedMemories().forEach((id) => {
        progress.unlockedMemories[id] = {
            unlockedAt: legacyUnlockedAt,
            source: "legacy",
        };
    });

    if (localStorage.getItem(legacyCoreMemoriesCompleteKey) === "true") {
        coreMemoryIds.forEach((id) => {
            progress.unlockedMemories[id] ??= {
                unlockedAt: legacyUnlockedAt,
                source: "legacy",
            };
            progress.completedMemories[id] ??= {
                firstPlayAt: legacyUnlockedAt,
                completedAt: legacyUnlockedAt,
                source: "legacy",
            };
        });
    }

    if (localStorage.getItem(legacyFinalGiftUnlockedKey) === "true") {
        progress.finalMemoryUnlocked = true;
        progress.finalMemoryUnlockedAt = legacyUnlockedAt;
    }

    progress.darkArchiveReady = localStorage.getItem(legacyDarkArchiveReadyKey) === "true";

    return progress;
};

const normalizeProgress = (value) => {
    const legacyProgress = readLegacyProgress();
    const progress = {
        ...createEmptyProgress(),
        ...(value && typeof value === "object" ? value : {}),
    };

    progress.version = storageVersion;
    progress.unlockedMemories = {
        ...legacyProgress.unlockedMemories,
        ...normalizeMemoryMap(progress.unlockedMemories),
    };
    progress.completedMemories = {
        ...legacyProgress.completedMemories,
        ...normalizeMemoryMap(progress.completedMemories),
    };
    progress.finalMemoryUnlocked = Boolean(progress.finalMemoryUnlocked || legacyProgress.finalMemoryUnlocked);
    progress.finalMemoryUnlockedAt = progress.finalMemoryUnlockedAt || legacyProgress.finalMemoryUnlockedAt;
    progress.finalUnlockSequenceStartedAt = progress.finalUnlockSequenceStartedAt || null;
    progress.finalUnlockSequenceCompletedAt = progress.finalUnlockSequenceCompletedAt || null;
    progress.darkArchiveReady = Boolean(progress.darkArchiveReady || legacyProgress.darkArchiveReady);
    progress.createdAt = progress.createdAt || null;
    progress.updatedAt = progress.updatedAt || null;

    return progress;
};

export const getProgress = () => {
    try {
        return normalizeProgress(JSON.parse(localStorage.getItem(progressStorageKey) ?? "null"));
    } catch {
        return normalizeProgress(null);
    }
};

const saveProgress = (progress) => {
    const nextProgress = normalizeProgress(progress);
    const timestamp = now();

    nextProgress.createdAt ||= timestamp;
    nextProgress.updatedAt = timestamp;
    localStorage.setItem(progressStorageKey, JSON.stringify(nextProgress));

    return nextProgress;
};

const getMemoryIdsFromMap = (map) => uniqueSortedIds(Object.keys(map));

export const getUnlockedMemories = () => getMemoryIdsFromMap(getProgress().unlockedMemories);

export const getCompletedMemories = () => getMemoryIdsFromMap(getProgress().completedMemories);

export const getCompletionCount = () => {
    const completedMemories = getCompletedMemories();

    return coreMemoryIds.filter((id) => completedMemories.includes(id)).length;
};

export const isMemoryUnlocked = (trackId) => {
    if (!isValidMemoryId(trackId)) {
        return false;
    }

    return Boolean(getProgress().unlockedMemories[normalizeId(trackId)]);
};

export const isMemoryCompleted = (trackId) => {
    if (!isValidMemoryId(trackId)) {
        return false;
    }

    return Boolean(getProgress().completedMemories[normalizeId(trackId)]);
};

export const markMemoryUnlocked = (trackId, options = {}) => {
    if (!isValidMemoryId(trackId)) {
        return { changed: false, reason: "invalid-memory", progress: getProgress() };
    }

    const id = normalizeId(trackId);
    const progress = getProgress();

    if (progress.unlockedMemories[id]) {
        return { changed: false, reason: "duplicate", progress };
    }

    progress.unlockedMemories[id] = {
        unlockedAt: options.unlockedAt || now(),
        source: options.source || "route",
    };

    return { changed: true, progress: saveProgress(progress) };
};

export const markMemoryCompleted = (trackId, options = {}) => {
    if (!isValidMemoryId(trackId)) {
        return { changed: false, reason: "invalid-memory", finalUnlockReady: false, progress: getProgress() };
    }

    const id = normalizeId(trackId);
    const progress = getProgress();

    if (!progress.unlockedMemories[id]) {
        return { changed: false, reason: "not-unlocked", finalUnlockReady: false, progress };
    }

    if (progress.completedMemories[id]) {
        return {
            changed: false,
            reason: "duplicate",
            finalUnlockReady: shouldBeginFinalUnlock(progress),
            progress,
        };
    }

    const timestamp = options.completedAt || now();
    progress.completedMemories[id] = {
        firstPlayAt: options.firstPlayAt || timestamp,
        completedAt: timestamp,
        source: options.source || "playback",
    };

    const savedProgress = saveProgress(progress);

    return {
        changed: true,
        finalUnlockReady: shouldBeginFinalUnlock(savedProgress),
        progress: savedProgress,
    };
};

const hasCoreCompletion = (progress = getProgress()) =>
    coreMemoryIds.every((id) => Boolean(progress.completedMemories[id]));

const shouldBeginFinalUnlock = (progress = getProgress()) =>
    hasCoreCompletion(progress)
    && !progress.finalMemoryUnlocked
    && !progress.finalUnlockSequenceStartedAt;

export const beginFinalUnlockSequence = () => {
    const progress = getProgress();

    if (!shouldBeginFinalUnlock(progress)) {
        return false;
    }

    progress.finalUnlockSequenceStartedAt = now();
    saveProgress(progress);
    return true;
};

export const completeFinalUnlockSequence = () => {
    const progress = getProgress();

    if (progress.finalUnlockSequenceCompletedAt) {
        return false;
    }

    progress.finalUnlockSequenceCompletedAt = now();
    saveProgress(progress);
    return true;
};

export const areCoreMemoriesUnlocked = () => {
    const unlockedMemories = getUnlockedMemories();

    return coreMemoryIds.every((id) => unlockedMemories.includes(id));
};

export const markCoreMemoriesComplete = () => {
    const progress = getProgress();
    const timestamp = now();

    coreMemoryIds.forEach((id) => {
        progress.unlockedMemories[id] ??= {
            unlockedAt: timestamp,
            source: "legacy-completion",
        };
        progress.completedMemories[id] ??= {
            firstPlayAt: timestamp,
            completedAt: timestamp,
            source: "legacy-completion",
        };
    });

    saveProgress(progress);
};

export const areCoreMemoriesComplete = () => hasCoreCompletion();

export const isFinalUnlocked = () => Boolean(getProgress().finalMemoryUnlocked);

export const isFinalGiftUnlocked = isFinalUnlocked;

export const unlockFinalGift = () => {
    const progress = getProgress();

    if (!hasCoreCompletion(progress)) {
        return false;
    }

    if (!progress.finalMemoryUnlocked) {
        progress.finalMemoryUnlocked = true;
        progress.finalMemoryUnlockedAt = now();
    }

    progress.finalUnlockSequenceCompletedAt ||= now();
    saveProgress(progress);
    return true;
};

export const markDarkArchiveReady = () => {
    const progress = getProgress();

    if (progress.darkArchiveReady) {
        return false;
    }

    progress.darkArchiveReady = true;
    saveProgress(progress);
    return true;
};

export const isDarkArchiveReady = () => Boolean(getProgress().darkArchiveReady);

export const shouldGateFinalMemory = () => !isFinalUnlocked();

export const saveUnlockedMemory = (trackId) => markMemoryUnlocked(trackId, {
    source: "legacy-api",
}).changed;

export const resetProgress = () => {
    localStorage.removeItem(progressStorageKey);
    localStorage.removeItem(legacyUnlockedMemoriesKey);
    localStorage.removeItem(legacyFinalGiftUnlockedKey);
    localStorage.removeItem(legacyDarkArchiveReadyKey);
    localStorage.removeItem(legacyCoreMemoriesCompleteKey);
};
