const companionById = {
    1: "moon",
    2: "rose",
    3: "feather",
    4: "blossom",
    5: "crystal",
    6: "sunrise",
    7: "butterflies",
    8: "film",
    9: "constellation",
    10: "letter",
    11: "notebook",
    12: "finale",
};

const makeParticle = (x, y, r = 1.6, className = "mc-particle") =>
    `<circle class="${className}" cx="${x}" cy="${y}" r="${r}" />`;

const makeStar = (x, y, scale = 1, className = "mc-star") =>
    `<path class="${className}" style="--mc-scale:${scale}" d="M${x} ${y - 7} L${x + 2.2} ${y - 2.2} L${x + 7} ${y} L${x + 2.2} ${y + 2.2} L${x} ${y + 7} L${x - 2.2} ${y + 2.2} L${x - 7} ${y} L${x - 2.2} ${y - 2.2}Z" />`;

const butterfly = (x, y, scale = 1) => `
    <g class="mc-butterfly" style="--mc-scale:${scale}" transform="translate(${x} ${y})">
        <path d="M0 0 C-18 -17 -34 -8 -27 12 C-19 32 -4 22 0 4Z" />
        <path d="M0 0 C18 -17 34 -8 27 12 C19 32 4 22 0 4Z" />
        <path d="M0 -2 C-3 9 -2 20 0 29 C2 20 3 9 0 -2Z" />
    </g>`;

const templates = {
    moon: `
        <g class="mc-main mc-moon">
            <circle cx="136" cy="88" r="38" />
            <circle cx="154" cy="74" r="36" />
        </g>
        <g class="mc-support mc-silver">
            ${makeStar(48, 56, 0.8)}${makeStar(230, 72, 0.6)}${makeStar(78, 180, 0.55)}
            ${makeParticle(50, 122)}${makeParticle(222, 148, 1.2)}${makeParticle(174, 196, 1.4)}
        </g>`,
    rose: `
        <g class="mc-main mc-rose" transform="translate(142 116)">
            <path d="M0 -44 C22 -46 35 -24 23 -8 C42 -3 43 26 17 31 C7 51 -25 42 -24 18 C-45 6 -31 -24 -9 -20 C-18 -33 -9 -43 0 -44Z" />
            <path d="M-5 -23 C14 -23 21 -4 8 8 C23 13 13 32 -4 24 C-22 35 -35 9 -16 -3 C-27 -17 -16 -27 -5 -23Z" />
            <path d="M-4 44 C10 16 32 4 55 -2" />
        </g>
        <g class="mc-support mc-gold">
            <path class="mc-petal" d="M58 78 C77 64 95 71 88 88 C76 100 63 94 58 78Z" />
            <path class="mc-petal" d="M216 154 C234 142 248 154 238 170 C223 180 212 170 216 154Z" />
            ${makeParticle(74, 176, 1.4)}${makeParticle(216, 62, 1.5)}${makeParticle(198, 210, 1.2)}
        </g>`,
    feather: `
        <g class="mc-main mc-feather" transform="translate(132 118) rotate(-18)">
            <path d="M0 -76 C44 -50 42 13 -4 78 C-18 35 -31 -24 0 -76Z" />
            <path d="M0 -66 C-5 -12 -5 38 -4 80" />
            <path d="M-4 -22 C-24 -16 -35 -4 -42 12" />
            <path d="M-3 5 C19 2 33 13 44 29" />
        </g>
        <g class="mc-support mc-light">
            ${makeParticle(72, 78, 1.8)}${makeParticle(214, 98, 1.3)}${makeParticle(76, 194, 1.2)}${makeParticle(210, 204, 1.5)}
        </g>`,
    blossom: `
        <g class="mc-support mc-mist">
            <path d="M22 174 C82 142 138 202 236 164" />
            <path d="M54 206 C112 178 168 224 246 194" />
        </g>
        <g class="mc-main mc-blossoms">
            <path class="mc-petal" d="M94 70 C111 57 127 70 118 88 C102 98 89 87 94 70Z" />
            <path class="mc-petal" d="M172 112 C192 101 205 120 190 136 C172 143 160 126 172 112Z" />
            <path class="mc-petal" d="M82 188 C101 176 117 190 106 207 C90 216 76 205 82 188Z" />
        </g>`,
    crystal: `
        <g class="mc-main mc-crystal" transform="translate(142 126)">
            <path d="M0 -72 L45 -24 L24 62 L-25 62 L-45 -24Z" />
            <path d="M0 -72 L0 62" />
            <path d="M-45 -24 L45 -24" />
            <path d="M0 -72 L-25 62" />
            <path d="M0 -72 L24 62" />
        </g>
        <g class="mc-support mc-reflections">
            <path d="M60 72 L92 60" /><path d="M198 82 L236 62" /><path d="M54 190 L94 174" />
            ${makeStar(218, 176, 0.7)}${makeStar(74, 126, 0.55)}
        </g>`,
    sunrise: `
        <g class="mc-main mc-sunrise">
            <path d="M60 168 A82 82 0 0 1 224 168Z" />
            <path d="M26 170 H258" />
            <path d="M142 38 V82" /><path d="M70 76 L98 104" /><path d="M214 76 L186 104" />
        </g>
        <g class="mc-support mc-birds">
            <path d="M58 72 C70 60 82 60 94 72 C106 60 118 60 130 72" />
            <path d="M186 104 C195 95 204 95 213 104 C222 95 231 95 240 104" />
        </g>`,
    butterflies: `
        <g class="mc-main mc-butterfly-field">
            ${butterfly(138, 114, 1.05)}${butterfly(76, 78, 0.72)}${butterfly(216, 176, 0.65)}
        </g>
        <g class="mc-support mc-flowers">
            <circle cx="64" cy="206" r="7" /><circle cx="56" cy="198" r="6" /><circle cx="72" cy="198" r="6" />
            <circle cx="214" cy="72" r="6" /><circle cx="206" cy="65" r="5" /><circle cx="222" cy="65" r="5" />
        </g>`,
    film: `
        <g class="mc-main mc-film" transform="translate(62 74) rotate(-7)">
            <rect width="164" height="92" rx="14" />
            <path d="M18 0 V92 M146 0 V92" />
            <path d="M34 18 H130 V74 H34Z" />
            <path d="M0 18 H18 M0 38 H18 M0 58 H18 M0 78 H18 M146 18 H164 M146 38 H164 M146 58 H164 M146 78 H164" />
        </g>
        <g class="mc-support mc-photos">
            <rect x="38" y="178" width="52" height="38" rx="6" />
            <rect x="196" y="48" width="48" height="36" rx="6" />
        </g>`,
    constellation: `
        <g class="mc-main mc-constellation">
            <path d="M58 166 L104 96 L158 132 L218 68" />
            <circle cx="58" cy="166" r="4" /><circle cx="104" cy="96" r="4" /><circle cx="158" cy="132" r="4" /><circle cx="218" cy="68" r="4" />
        </g>
        <g class="mc-support mc-shooting-stars">
            <path d="M52 60 L106 38" /><path d="M188 202 L244 176" />
            ${makeStar(132, 52, 0.55)}${makeStar(224, 128, 0.45)}
        </g>`,
    letter: `
        <g class="mc-main mc-letter" transform="translate(74 76)">
            <rect width="140" height="96" rx="14" />
            <path d="M12 22 L70 62 L128 22" />
            <path d="M34 118 C82 90 120 112 156 84" />
        </g>
        <g class="mc-support mc-ink">
            <circle cx="216" cy="190" r="5" /><circle cx="228" cy="202" r="2.5" />
        </g>`,
    notebook: `
        <g class="mc-main mc-notebook" transform="translate(72 62)">
            <rect width="118" height="146" rx="12" />
            <path d="M24 34 H92 M24 58 H96 M24 82 H84 M24 106 H92" />
            <path d="M10 18 V134" />
        </g>
        <g class="mc-support mc-pen" transform="translate(178 84) rotate(23)">
            <path d="M0 0 H72 L58 14 H0Z" />
            <path d="M58 14 L68 30 L72 0" />
            <path d="M4 126 C28 96 54 112 76 78" />
        </g>`,
    finale: `
        <g class="mc-main mc-finale">
            <circle class="mc-finale-moon" cx="92" cy="80" r="26" />
            ${butterfly(176, 104, 0.8)}
            <path class="mc-finale-rose" d="M80 194 C92 174 116 180 108 202 C98 222 76 214 80 194Z" />
            <path class="mc-finale-feather" d="M184 188 C216 166 226 120 198 84 C186 124 180 156 184 188Z" />
            ${makeStar(220, 66, 0.56)}${makeStar(62, 132, 0.5)}
            <circle class="mc-finale-flower" cx="142" cy="214" r="7" />
        </g>`,
};

const resolveCompanionType = (track) => {
    if (/him/i.test(track.title)) {
        return "notebook";
    }

    if (/dekha hi nahi/i.test(track.title)) {
        return "finale";
    }

    return companionById[Number(track.id)] ?? "finale";
};

const createCompanion = (track) => {
    const type = resolveCompanionType(track);
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");

    svg.classList.add("memory-companion", `memory-companion-${type}`);
    svg.setAttribute("viewBox", "0 0 284 256");
    svg.setAttribute("aria-hidden", "true");
    svg.dataset.memoryCompanion = type;
    svg.innerHTML = templates[type] ?? templates.finale;

    return svg;
};

export const initMemoryCompanion = (player, track) => {
    const host = player.closest("[data-track-page]") ?? player;

    if (!host || host.querySelector("[data-memory-companion]")) {
        return;
    }

    const companion = createCompanion(track);
    host.append(companion);

    player.addEventListener("memory-player:play", () => {
        companion.classList.remove("is-ending", "is-paused");
        companion.classList.add("is-active");
    });

    player.addEventListener("memory-player:pause", () => {
        companion.classList.toggle("is-paused", companion.classList.contains("is-active"));
    });

    player.addEventListener("memory-player:ended", () => {
        companion.classList.remove("is-paused");
        companion.classList.add("is-ending");

        window.setTimeout(() => {
            companion.classList.remove("is-active", "is-ending");
        }, 720);
    });
};
