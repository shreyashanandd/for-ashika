const unlockedMemoriesKey = "forAshika:unlockedMemories";
const finalGiftUnlockedKey = "forAshika:finalGiftUnlocked";
const darkArchiveReadyKey = "forAshika:darkArchiveReady";
const coreMemoriesCompleteKey = "forAshika:coreMemoriesComplete";
const coreMemoryIds = Array.from({ length: 11 }, (_, index) => index + 1);
const finalMemoryId = 12;

export const progressionRoutes = {
    celebration: "../../celebration.html",
    celebrationFromRoot: "celebration.html",
    finalMemory: "../../qr/12/",
    finalMemoryFromRoot: "qr/12/",
};

export const getUnlockedMemories = () => {
    try {
        const storedMemories = JSON.parse(localStorage.getItem(unlockedMemoriesKey) ?? "[]");

        if (!Array.isArray(storedMemories)) {
            return [];
        }

        return storedMemories
            .map((id) => Number(id))
            .filter((id, index, memories) => id >= 1 && id <= finalMemoryId && memories.indexOf(id) === index)
            .sort((a, b) => a - b);
    } catch {
        return [];
    }
};

export const saveUnlockedMemory = (trackId) => {
    const id = Number(trackId);

    if (!Number.isInteger(id) || id < 1 || id > finalMemoryId) {
        return false;
    }

    const memories = getUnlockedMemories();

    if (memories.includes(id)) {
        return false;
    }

    localStorage.setItem(unlockedMemoriesKey, JSON.stringify([...memories, id].sort((a, b) => a - b)));
    return true;
};

export const areCoreMemoriesUnlocked = () => {
    const memories = getUnlockedMemories();

    return coreMemoryIds.every((id) => memories.includes(id));
};

export const markCoreMemoriesComplete = () => {
    localStorage.setItem(coreMemoriesCompleteKey, "true");
};

export const areCoreMemoriesComplete = () =>
    localStorage.getItem(coreMemoriesCompleteKey) === "true" || areCoreMemoriesUnlocked();

export const isFinalGiftUnlocked = () => localStorage.getItem(finalGiftUnlockedKey) === "true";

export const unlockFinalGift = () => {
    markCoreMemoriesComplete();
    localStorage.setItem(finalGiftUnlockedKey, "true");
};

export const markDarkArchiveReady = () => {
    localStorage.setItem(darkArchiveReadyKey, "true");
};

export const isDarkArchiveReady = () => localStorage.getItem(darkArchiveReadyKey) === "true";

export const shouldGateFinalMemory = () => !isFinalGiftUnlocked();
