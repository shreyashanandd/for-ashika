import { isDarkArchiveReady } from "../../js/progression.js";

if (!isDarkArchiveReady()) {
    window.location.replace("scanner.html");
}

const mascot = document.querySelector("[data-dark-mascot]");
const developerLog = document.querySelector("[data-developer-log]");
const revealKey = "forAshika:developerLogRevealed";
const mascotCountKey = "forAshika:darkMascotInteractions";
const revealThreshold = 7;

const revealDeveloperLog = () => {
    if (!developerLog) {
        return;
    }

    developerLog.hidden = false;
    developerLog.classList.add("is-revealed");
    localStorage.setItem(revealKey, "true");
};

if (localStorage.getItem(revealKey) === "true") {
    revealDeveloperLog();
}

mascot?.addEventListener("click", () => {
    const nextCount = Number(localStorage.getItem(mascotCountKey) ?? "0") + 1;
    localStorage.setItem(mascotCountKey, String(nextCount));
    mascot.classList.remove("has-been-tapped");
    void mascot.offsetWidth;
    mascot.classList.add("has-been-tapped");

    if (nextCount >= revealThreshold) {
        revealDeveloperLog();
    }
});
