const companionRegistry = new Map();

const DEFAULT_TIMING = {
    entryDelay: 1000,
    settleDelay: 2600,
    exitDuration: 1800,
};

const DEFAULT_CONFIG = {
    id: "default",
    className: "",
    timing: DEFAULT_TIMING,
    cssVars: {},
    companion: null,
    particles: [],
};

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

const mergeConfig = (config) => ({
    ...DEFAULT_CONFIG,
    ...config,
    timing: {
        ...DEFAULT_TIMING,
        ...(config.timing ?? {}),
    },
    cssVars: {
        ...(config.cssVars ?? {}),
    },
    particles: [...(config.particles ?? [])],
});

export const registerMemoryCompanion = (key, config) => {
    if (!key || !config) {
        return;
    }

    companionRegistry.set(key, mergeConfig({ ...config, id: config.id ?? key }));
};

const createSvgCompanion = (config) => {
    if (!config.companion?.svg) {
        return null;
    }

    const svg = document.createElementNS(SVG_NAMESPACE, "svg");
    svg.classList.add("memory-companion-figure");

    if (config.companion.className) {
        svg.classList.add(config.companion.className);
    }

    svg.setAttribute("viewBox", config.companion.viewBox ?? "0 0 240 240");
    svg.setAttribute("aria-hidden", "true");
    svg.dataset.memoryCompanionFigure = config.id;
    svg.innerHTML = config.companion.svg;

    return svg;
};

const createParticle = (particle, index) => {
    const element = document.createElement("span");
    element.className = `memory-companion-particle ${particle.className ?? ""}`.trim();
    element.style.setProperty("--memory-particle-x", particle.x ?? "50%");
    element.style.setProperty("--memory-particle-y", particle.y ?? "50%");
    element.style.setProperty("--memory-particle-size", particle.size ?? "0.25rem");
    element.style.setProperty("--memory-particle-delay", `${particle.delay ?? index * 180}ms`);
    element.style.setProperty("--memory-particle-duration", `${particle.duration ?? 4200}ms`);
    element.style.setProperty("--memory-particle-opacity", String(particle.opacity ?? 0.56));
    element.style.setProperty("--memory-particle-dim-opacity", String((particle.opacity ?? 0.56) * 0.62));
    element.style.setProperty("--memory-particle-drift-x", particle.driftX ?? "0.1rem");
    element.style.setProperty("--memory-particle-drift-y", particle.driftY ?? "-0.38rem");

    return element;
};

const createLayer = (config) => {
    const layer = document.createElement("div");
    layer.classList.add("memory-companion-layer");

    if (config.className) {
        layer.classList.add(config.className);
    }

    layer.dataset.memoryCompanion = config.id;
    layer.setAttribute("aria-hidden", "true");
    layer.style.setProperty("--memory-entry-delay", `${config.timing.entryDelay}ms`);
    layer.style.setProperty("--memory-settle-delay", `${config.timing.settleDelay}ms`);
    layer.style.setProperty("--memory-exit-duration", `${config.timing.exitDuration}ms`);

    const ambient = document.createElement("span");
    ambient.className = "memory-companion-ambient";
    layer.append(ambient);

    const companion = createSvgCompanion(config);

    if (companion) {
        layer.append(companion);
    }

    if (config.particles.length) {
        const particleLayer = document.createElement("span");
        particleLayer.className = "memory-companion-particles";
        config.particles.forEach((particle, index) => {
            particleLayer.append(createParticle(particle, index));
        });
        layer.append(particleLayer);
    }

    return layer;
};

const resolveCompanionConfig = (track) => {
    const keys = [
        track?.memoryCompanion,
        track?.memoryTheme,
        track?.theme,
        String(track?.id ?? ""),
    ].filter(Boolean);

    for (const key of keys) {
        if (companionRegistry.has(key)) {
            return companionRegistry.get(key);
        }
    }

    return null;
};

const applyCssVars = (elements, cssVars) => {
    Object.entries(cssVars).forEach(([property, value]) => {
        elements.forEach((element) => {
            element.style.setProperty(property, value);
        });
    });
};

const setState = (host, player, state) => {
    const states = ["is-memory-previewing", "is-memory-playing", "is-memory-paused", "is-memory-ending", "is-memory-settled"];
    host.classList.remove(...states);
    player.classList.remove(...states);

    if (!state) {
        return;
    }

    host.classList.add(state);
    player.classList.add(state);
};

const scheduleSettle = (host, player, timers, delay) => {
    timers.push(window.setTimeout(() => {
        if (host.classList.contains("is-memory-playing") || host.classList.contains("is-memory-previewing")) {
            host.classList.add("is-memory-settled");
            player.classList.add("is-memory-settled");
        }
    }, delay));
};

const clearTimers = (timers) => {
    while (timers.length) {
        window.clearTimeout(timers.pop());
    }
};

const moonlightStars = Array.from({ length: 11 }, (_, index) => {
    const positions = [
        ["12%", "18%", "0.18rem", 0, "-0.18rem", "-0.42rem"],
        ["21%", "34%", "0.12rem", 520, "0.12rem", "-0.28rem"],
        ["74%", "18%", "0.16rem", 760, "0.22rem", "-0.36rem"],
        ["86%", "34%", "0.11rem", 1120, "-0.08rem", "-0.24rem"],
        ["69%", "55%", "0.13rem", 1460, "0.16rem", "-0.34rem"],
        ["16%", "63%", "0.1rem", 1820, "-0.1rem", "-0.22rem"],
        ["82%", "72%", "0.14rem", 2140, "0.2rem", "-0.4rem"],
        ["32%", "14%", "0.1rem", 2480, "-0.14rem", "-0.2rem"],
        ["58%", "28%", "0.12rem", 2860, "0.1rem", "-0.32rem"],
        ["9%", "79%", "0.11rem", 3200, "-0.2rem", "-0.24rem"],
        ["91%", "12%", "0.1rem", 3520, "0.08rem", "-0.18rem"],
    ][index];

    return {
        className: "memory-companion-star",
        x: positions[0],
        y: positions[1],
        size: positions[2],
        delay: positions[3],
        duration: 5200 + index * 190,
        opacity: index % 3 === 0 ? 0.74 : 0.52,
        driftX: positions[4],
        driftY: positions[5],
    };
});

const particlesFrom = (className, items) => items.map((item, index) => ({
    className,
    x: item[0],
    y: item[1],
    size: item[2],
    delay: item[3] ?? index * 260,
    duration: item[4] ?? 5200,
    opacity: item[5] ?? 0.52,
    driftX: item[6] ?? "0.12rem",
    driftY: item[7] ?? "-0.42rem",
}));

registerMemoryCompanion("moonlight", {
    className: "memory-companion-layer-moonlight",
    timing: {
        entryDelay: 1000,
        settleDelay: 4200,
        exitDuration: 1900,
    },
    cssVars: {
        "--memory-ambient-color": "rgb(231 238 255 / 54%)",
        "--memory-ambient-core": "rgb(255 255 255 / 78%)",
        "--memory-ambient-edge": "rgb(189 204 235 / 26%)",
        "--memory-progress-accent": "rgb(218 229 255)",
        "--memory-progress-strong": "rgb(139 156 196)",
        "--memory-progress-glow": "rgb(204 219 255 / 54%)",
        "--memory-artwork-glow": "rgb(208 222 255 / 58%)",
        "--memory-artwork-glow-soft": "rgb(255 255 255 / 68%)",
        "--memory-waveform-color": "rgb(151 169 207)",
        "--memory-waveform-active": "rgb(236 242 255)",
    },
    companion: {
        className: "memory-companion-moonlight",
        viewBox: "0 0 240 240",
        svg: `
            <defs>
                <radialGradient id="moonlightMoonGradient" cx="34%" cy="26%" r="74%">
                    <stop offset="0%" stop-color="#ffffff" />
                    <stop offset="44%" stop-color="#fffaf0" />
                    <stop offset="78%" stop-color="#e9efff" />
                    <stop offset="100%" stop-color="#cfdaf6" />
                </radialGradient>
                <radialGradient id="moonlightCraterGradient" cx="40%" cy="35%" r="70%">
                    <stop offset="0%" stop-color="#ffffff" stop-opacity="0.58" />
                    <stop offset="100%" stop-color="#9fb1d7" stop-opacity="0.32" />
                </radialGradient>
                <filter id="moonlightSoftGlow" x="-55%" y="-55%" width="210%" height="210%">
                    <feGaussianBlur stdDeviation="8.5" result="blur" />
                    <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                    </feMerge>
                </filter>
                <linearGradient id="moonlightRim" x1="72" x2="166" y1="70" y2="162" gradientUnits="userSpaceOnUse">
                    <stop offset="0" stop-color="#ffffff" stop-opacity="0.78" />
                    <stop offset="1" stop-color="#9fb1d7" stop-opacity="0.28" />
                </linearGradient>
            </defs>
            <g class="memory-moon-aura" filter="url(#moonlightSoftGlow)">
                <path d="M54 119 C56 76 84 48 123 45 C164 42 188 73 187 113 C186 153 158 183 118 181 C79 179 52 158 54 119Z" />
            </g>
            <g class="memory-moon-body">
                <path class="memory-moon-shape" d="M72 118 C72 85 93 61 124 58 C157 55 176 80 175 114 C174 149 151 170 119 168 C88 166 71 149 72 118Z" />
                <path class="memory-moon-rim" d="M86 85 C108 61 151 61 166 94 C177 119 165 151 139 160" />
                <circle class="memory-moon-crater memory-moon-crater-large" cx="106" cy="101" r="9" />
                <circle class="memory-moon-crater" cx="139" cy="130" r="7" />
                <circle class="memory-moon-crater memory-moon-crater-soft" cx="133" cy="92" r="5" />
                <circle class="memory-moon-crater memory-moon-crater-soft" cx="111" cy="142" r="4" />
                <path class="memory-moon-texture" d="M91 119 C103 114 116 116 126 123 M131 107 C142 104 151 108 157 116 M96 133 C104 138 113 139 121 136" />
                <path class="memory-moon-smile" d="M101 128 C112 137 132 138 144 127" />
            </g>
            <g class="memory-moon-sparkles">
                <path d="M58 72 L61 81 L70 84 L61 87 L58 96 L55 87 L46 84 L55 81Z" />
                <path d="M183 68 L185 75 L192 77 L185 79 L183 86 L181 79 L174 77 L181 75Z" />
                <circle cx="69" cy="157" r="2.5" />
                <circle cx="185" cy="154" r="2" />
            </g>
        `,
    },
    particles: moonlightStars,
});

registerMemoryCompanion("rose-garden", {
    className: "memory-companion-layer-rose-garden",
    timing: { entryDelay: 1040, settleDelay: 4300, exitDuration: 1700 },
    cssVars: {
        "--memory-ambient-color": "rgb(255 210 203 / 44%)",
        "--memory-ambient-core": "rgb(255 244 238 / 72%)",
        "--memory-ambient-edge": "rgb(217 79 134 / 18%)",
        "--memory-progress-accent": "rgb(255 205 197)",
        "--memory-progress-strong": "rgb(217 79 134)",
        "--memory-progress-glow": "rgb(255 170 180 / 38%)",
        "--memory-artwork-glow": "rgb(255 206 196 / 46%)",
        "--memory-artwork-glow-soft": "rgb(255 244 238 / 66%)",
        "--memory-waveform-color": "rgb(205 101 137)",
        "--memory-waveform-active": "rgb(255 224 218)",
    },
    companion: {
        className: "memory-companion-rose-garden",
        viewBox: "0 0 240 240",
        svg: `
            <defs>
                <radialGradient id="roseBloomGradient" cx="42%" cy="28%" r="72%">
                    <stop offset="0%" stop-color="#fff6f3" />
                    <stop offset="45%" stop-color="#f5a3b8" />
                    <stop offset="100%" stop-color="#b93d70" />
                </radialGradient>
                <linearGradient id="roseStemGradient" x1="120" x2="150" y1="112" y2="214" gradientUnits="userSpaceOnUse">
                    <stop offset="0" stop-color="#7cc9a2" stop-opacity="0.82" />
                    <stop offset="1" stop-color="#4f8a65" stop-opacity="0.48" />
                </linearGradient>
            </defs>
            <g class="rose-stem">
                <path d="M122 114 C117 146 124 177 112 212" />
                <path d="M119 162 C92 146 76 151 61 169 C83 174 101 172 119 162Z" />
                <path d="M124 181 C151 164 173 169 184 190 C159 192 141 190 124 181Z" />
            </g>
            <g class="rose-bloom">
                <path class="rose-petal rose-petal-back" d="M73 104 C51 73 68 40 103 43 C120 20 156 25 164 57 C198 66 199 106 169 124 C154 153 108 155 92 127 C83 123 77 115 73 104Z" />
                <path class="rose-petal" d="M94 105 C72 82 82 54 112 58 C130 42 158 54 155 84 C174 100 161 129 134 129 C112 141 88 127 94 105Z" />
                <path class="rose-petal rose-petal-front" d="M113 103 C99 86 107 70 125 75 C142 67 153 85 144 101 C150 120 128 130 115 115 C105 113 104 107 113 103Z" />
                <path class="rose-fold" d="M101 97 C114 88 130 88 143 99 M94 114 C111 105 130 108 141 123 M119 77 C129 88 130 100 122 113" />
            </g>
        `,
    },
    particles: particlesFrom("memory-companion-petal-particle", [
        ["24%", "31%", "0.7rem", 900, 7200, 0.34, "1.6rem", "0.9rem"],
        ["78%", "24%", "0.54rem", 2800, 7600, 0.28, "-1.2rem", "0.75rem"],
        ["64%", "68%", "0.46rem", 4800, 8200, 0.24, "1rem", "0.55rem"],
    ]),
});

registerMemoryCompanion("feather-gentle", {
    className: "memory-companion-layer-feather-gentle",
    timing: { entryDelay: 980, settleDelay: 3900, exitDuration: 1800 },
    cssVars: {
        "--memory-ambient-color": "rgb(255 255 255 / 50%)",
        "--memory-ambient-core": "rgb(246 239 255 / 62%)",
        "--memory-ambient-edge": "rgb(230 216 255 / 18%)",
        "--memory-progress-accent": "rgb(243 236 255)",
        "--memory-progress-strong": "rgb(185 151 207)",
        "--memory-progress-glow": "rgb(235 225 255 / 42%)",
        "--memory-artwork-glow": "rgb(246 239 255 / 50%)",
        "--memory-artwork-glow-soft": "rgb(255 255 255 / 72%)",
        "--memory-waveform-color": "rgb(173 142 197)",
        "--memory-waveform-active": "rgb(255 255 255)",
    },
    companion: {
        className: "memory-companion-feather-gentle",
        viewBox: "0 0 240 240",
        svg: `
            <g class="gentle-feather">
                <path class="feather-spine" d="M78 190 C113 150 144 106 168 46" />
                <path class="feather-body" d="M84 182 C66 130 94 70 165 45 C162 102 133 156 84 182Z" />
                <path class="feather-vein" d="M104 151 C91 145 81 139 73 130 M116 133 C101 123 90 113 83 101 M130 112 C116 102 107 91 102 78 M141 92 C130 83 122 74 118 62 M112 159 C128 153 143 146 158 136 M124 138 C140 130 153 120 166 108 M136 116 C150 106 162 94 174 80" />
            </g>
        `,
    },
    particles: particlesFrom("memory-companion-dust-particle", [
        ["18%", "22%", "0.16rem", 400, 5200, 0.36],
        ["29%", "62%", "0.12rem", 1250, 6000, 0.28, "-0.2rem", "-0.55rem"],
        ["73%", "31%", "0.14rem", 2100, 6400, 0.34, "0.34rem", "-0.62rem"],
        ["84%", "70%", "0.1rem", 3100, 6800, 0.24],
        ["53%", "16%", "0.12rem", 4200, 7200, 0.3],
    ]),
});

registerMemoryCompanion("evening-blossom", {
    className: "memory-companion-layer-evening-blossom",
    timing: { entryDelay: 1080, settleDelay: 4500, exitDuration: 1900 },
    cssVars: {
        "--memory-ambient-color": "rgb(255 189 217 / 38%)",
        "--memory-ambient-core": "rgb(255 255 255 / 64%)",
        "--memory-ambient-edge": "rgb(230 216 255 / 24%)",
        "--memory-progress-accent": "rgb(255 204 222)",
        "--memory-progress-strong": "rgb(185 151 207)",
        "--memory-progress-glow": "rgb(255 189 217 / 42%)",
        "--memory-artwork-glow": "rgb(255 189 217 / 40%)",
        "--memory-artwork-glow-soft": "rgb(255 255 255 / 64%)",
        "--memory-waveform-color": "rgb(185 151 207)",
        "--memory-waveform-active": "rgb(255 230 238)",
    },
    companion: {
        className: "memory-companion-evening-blossom",
        viewBox: "0 0 240 240",
        svg: `
            <g class="blossom-branch">
                <path d="M42 149 C82 124 126 111 196 84" />
                <path d="M103 122 C93 101 96 80 114 61" />
                <path d="M142 107 C151 88 168 72 190 63" />
            </g>
            <g class="blossom-flower blossom-one">
                <circle cx="93" cy="113" r="5" />
                <path d="M93 91 C104 101 102 112 93 118 C84 111 83 100 93 91Z" />
                <path d="M111 111 C101 122 90 121 84 113 C91 104 102 103 111 111Z" />
                <path d="M76 112 C87 104 98 106 103 115 C94 122 83 121 76 112Z" />
            </g>
            <g class="blossom-flower blossom-two">
                <circle cx="151" cy="92" r="4" />
                <path d="M151 74 C160 83 158 93 151 98 C143 92 143 82 151 74Z" />
                <path d="M167 92 C158 101 148 100 143 93 C149 85 159 85 167 92Z" />
                <path d="M136 93 C144 86 154 87 159 95 C151 101 142 101 136 93Z" />
            </g>
            <g class="evening-mist">
                <path d="M40 167 C78 152 118 158 155 148 C177 142 191 138 207 143" />
                <path d="M57 185 C93 173 126 179 163 168 C181 163 195 162 210 168" />
            </g>
        `,
    },
    particles: particlesFrom("memory-companion-blossom-petal", [
        ["12%", "34%", "0.5rem", 800, 7600, 0.42, "2rem", "0.7rem"],
        ["76%", "18%", "0.42rem", 1700, 7200, 0.34, "-1.7rem", "1rem"],
        ["41%", "77%", "0.36rem", 2900, 8200, 0.3, "1.2rem", "0.7rem"],
        ["86%", "62%", "0.32rem", 3900, 8800, 0.26, "-1rem", "0.5rem"],
    ]),
});

registerMemoryCompanion("crystal-prism", {
    className: "memory-companion-layer-crystal-prism",
    timing: { entryDelay: 1020, settleDelay: 4100, exitDuration: 1700 },
    cssVars: {
        "--memory-ambient-color": "rgb(243 236 255 / 46%)",
        "--memory-ambient-core": "rgb(255 255 255 / 72%)",
        "--memory-ambient-edge": "rgb(255 220 202 / 22%)",
        "--memory-progress-accent": "rgb(230 216 255)",
        "--memory-progress-strong": "rgb(217 79 134)",
        "--memory-progress-glow": "rgb(230 216 255 / 48%)",
        "--memory-artwork-glow": "rgb(230 216 255 / 44%)",
        "--memory-artwork-glow-soft": "rgb(255 255 255 / 66%)",
        "--memory-waveform-color": "rgb(185 151 207)",
        "--memory-waveform-active": "rgb(255 239 217)",
    },
    companion: {
        className: "memory-companion-crystal-prism",
        viewBox: "0 0 240 240",
        svg: `
            <g class="crystal-rays">
                <path d="M132 105 L201 77" />
                <path d="M134 118 L211 116" />
                <path d="M128 131 L200 160" />
            </g>
            <g class="crystal-body">
                <path class="crystal-face crystal-face-one" d="M105 42 L159 83 L142 174 L83 151 L75 83Z" />
                <path class="crystal-face crystal-face-two" d="M105 42 L120 124 L83 151 L75 83Z" />
                <path class="crystal-face crystal-face-three" d="M105 42 L159 83 L120 124Z" />
                <path class="crystal-face crystal-face-four" d="M120 124 L159 83 L142 174 L83 151Z" />
                <path class="crystal-edge" d="M105 42 L75 83 L83 151 L142 174 L159 83 Z M105 42 L120 124 L142 174 M120 124 L75 83 M120 124 L159 83" />
            </g>
            <g class="crystal-glints">
                <path d="M66 75 L69 84 L78 87 L69 90 L66 99 L63 90 L54 87 L63 84Z" />
                <path d="M178 55 L180 62 L187 64 L180 66 L178 73 L176 66 L169 64 L176 62Z" />
            </g>
        `,
    },
    particles: particlesFrom("memory-companion-prism-glint", [
        ["22%", "25%", "0.18rem", 700, 3600, 0.44],
        ["78%", "38%", "0.14rem", 1600, 4200, 0.36],
        ["69%", "72%", "0.16rem", 2500, 4600, 0.3],
    ]),
});

registerMemoryCompanion("hope-sunrise", {
    className: "memory-companion-layer-hope-sunrise",
    timing: { entryDelay: 1000, settleDelay: 4700, exitDuration: 1800 },
    cssVars: {
        "--memory-ambient-color": "rgb(255 220 202 / 52%)",
        "--memory-ambient-core": "rgb(255 247 211 / 70%)",
        "--memory-ambient-edge": "rgb(255 189 120 / 20%)",
        "--memory-progress-accent": "rgb(255 220 202)",
        "--memory-progress-strong": "rgb(217 119 79)",
        "--memory-progress-glow": "rgb(255 220 202 / 50%)",
        "--memory-artwork-glow": "rgb(255 220 202 / 52%)",
        "--memory-artwork-glow-soft": "rgb(255 255 255 / 58%)",
        "--memory-waveform-color": "rgb(201 124 91)",
        "--memory-waveform-active": "rgb(255 235 205)",
    },
    companion: {
        className: "memory-companion-hope-sunrise",
        viewBox: "0 0 240 240",
        svg: `
            <g class="sunrise-horizon">
                <path d="M45 157 C72 139 96 143 121 156 C145 169 170 166 196 150" />
                <path d="M51 177 C86 164 114 170 146 181 C168 188 189 184 210 174" />
            </g>
            <g class="sunrise-sun">
                <path d="M74 157 C78 122 101 100 130 100 C160 100 183 123 186 157Z" />
                <path class="sunrise-ray" d="M130 77 L130 45 M102 84 L89 58 M159 84 L174 58 M80 111 L53 96 M181 111 L207 96" />
            </g>
            <g class="sunrise-birds">
                <path d="M65 88 C72 82 78 82 85 89 C92 82 99 82 106 88" />
                <path d="M168 72 C174 67 180 67 186 73 C192 67 198 67 204 72" />
            </g>
        `,
    },
    particles: particlesFrom("memory-companion-warm-dust", [
        ["19%", "68%", "0.18rem", 1200, 6500, 0.25, "0.3rem", "-0.55rem"],
        ["70%", "23%", "0.14rem", 2300, 7000, 0.22, "-0.2rem", "-0.42rem"],
        ["84%", "61%", "0.12rem", 3600, 7600, 0.2],
    ]),
});

registerMemoryCompanion("eyes-butterflies", {
    className: "memory-companion-layer-eyes-butterflies",
    timing: { entryDelay: 960, settleDelay: 5200, exitDuration: 1900 },
    cssVars: {
        "--memory-ambient-color": "rgb(230 216 255 / 48%)",
        "--memory-ambient-core": "rgb(255 255 255 / 68%)",
        "--memory-ambient-edge": "rgb(255 189 217 / 20%)",
        "--memory-progress-accent": "rgb(230 216 255)",
        "--memory-progress-strong": "rgb(217 79 134)",
        "--memory-progress-glow": "rgb(230 216 255 / 48%)",
        "--memory-artwork-glow": "rgb(230 216 255 / 50%)",
        "--memory-artwork-glow-soft": "rgb(255 255 255 / 68%)",
        "--memory-waveform-color": "rgb(173 142 197)",
        "--memory-waveform-active": "rgb(255 226 239)",
    },
    companion: {
        className: "memory-companion-eyes-butterflies",
        viewBox: "0 0 300 240",
        svg: `
            <g class="butterfly-orbit">
                <g class="elegant-butterfly butterfly-a">
                    <path d="M139 104 C109 77 89 88 91 116 C94 143 121 143 141 121Z" />
                    <path d="M159 104 C189 77 209 88 207 116 C204 143 177 143 157 121Z" />
                    <path d="M142 124 C120 139 120 161 143 160 C153 159 158 142 151 128Z" />
                    <path d="M156 124 C178 139 178 161 155 160 C145 159 140 142 147 128Z" />
                    <path class="butterfly-body" d="M149 100 C146 116 146 135 149 158" />
                </g>
                <g class="elegant-butterfly butterfly-b">
                    <path d="M70 78 C51 63 37 70 39 88 C41 104 58 105 72 91Z" />
                    <path d="M85 78 C104 63 118 70 116 88 C114 104 97 105 83 91Z" />
                    <path class="butterfly-body" d="M78 76 C76 87 76 98 78 108" />
                </g>
                <g class="elegant-butterfly butterfly-c">
                    <path d="M219 161 C198 146 185 154 188 173 C191 190 209 188 222 175Z" />
                    <path d="M235 161 C256 146 269 154 266 173 C263 190 245 188 232 175Z" />
                    <path class="butterfly-body" d="M227 158 C225 171 225 184 227 196" />
                </g>
            </g>
            <g class="wildflowers">
                <circle cx="38" cy="211" r="5" />
                <circle cx="51" cy="205" r="4" />
                <path d="M39 216 C37 224 35 230 31 236 M52 210 C55 222 57 229 62 236" />
                <circle cx="260" cy="212" r="5" />
                <circle cx="248" cy="205" r="4" />
                <path d="M259 217 C262 225 264 231 269 236 M248 210 C245 222 243 229 237 236" />
            </g>
        `,
    },
    particles: particlesFrom("memory-companion-butterfly-dust", [
        ["18%", "82%", "0.16rem", 1500, 6200, 0.3],
        ["82%", "24%", "0.12rem", 2200, 7000, 0.26],
        ["52%", "18%", "0.14rem", 3400, 7600, 0.28],
    ]),
});

registerMemoryCompanion("vintage-film", {
    className: "memory-companion-layer-vintage-film",
    timing: { entryDelay: 1120, settleDelay: 4300, exitDuration: 1700 },
    cssVars: {
        "--memory-ambient-color": "rgb(255 220 202 / 44%)",
        "--memory-ambient-core": "rgb(255 248 232 / 62%)",
        "--memory-ambient-edge": "rgb(185 121 88 / 18%)",
        "--memory-progress-accent": "rgb(255 220 202)",
        "--memory-progress-strong": "rgb(185 121 88)",
        "--memory-progress-glow": "rgb(255 220 202 / 42%)",
        "--memory-artwork-glow": "rgb(255 220 202 / 44%)",
        "--memory-artwork-glow-soft": "rgb(255 248 232 / 60%)",
        "--memory-waveform-color": "rgb(172 111 88)",
        "--memory-waveform-active": "rgb(255 237 216)",
    },
    companion: {
        className: "memory-companion-vintage-film",
        viewBox: "0 0 260 220",
        svg: `
            <g class="film-strip">
                <path d="M55 53 L198 74 L184 171 L41 150Z" />
                <path d="M74 69 L111 75 L103 128 L66 122Z M121 77 L158 83 L150 136 L113 130Z M168 85 L190 88 L182 141 L160 138Z" />
                <path class="film-holes" d="M58 60 L66 61 M54 83 L62 84 M51 106 L59 107 M47 129 L55 130 M190 78 L198 79 M187 101 L195 102 M184 124 L192 125 M180 147 L188 148" />
            </g>
            <g class="photo-stack">
                <path d="M86 121 L168 111 L177 174 L95 185Z" />
                <path d="M101 137 C119 122 142 128 160 150 C148 151 134 156 123 171 C117 156 109 146 101 137Z" />
            </g>
        `,
    },
    particles: particlesFrom("memory-companion-paper-grain", [
        ["19%", "27%", "0.12rem", 500, 5400, 0.2],
        ["74%", "32%", "0.1rem", 1300, 6200, 0.18],
        ["32%", "78%", "0.14rem", 2400, 6800, 0.22],
        ["88%", "71%", "0.1rem", 3600, 7600, 0.16],
    ]),
});

registerMemoryCompanion("wonder-constellation", {
    className: "memory-companion-layer-wonder-constellation",
    timing: { entryDelay: 1060, settleDelay: 4700, exitDuration: 1800 },
    cssVars: {
        "--memory-ambient-color": "rgb(231 238 255 / 42%)",
        "--memory-ambient-core": "rgb(255 255 255 / 58%)",
        "--memory-ambient-edge": "rgb(230 216 255 / 22%)",
        "--memory-progress-accent": "rgb(231 238 255)",
        "--memory-progress-strong": "rgb(139 156 196)",
        "--memory-progress-glow": "rgb(204 219 255 / 42%)",
        "--memory-artwork-glow": "rgb(204 219 255 / 40%)",
        "--memory-artwork-glow-soft": "rgb(255 255 255 / 62%)",
        "--memory-waveform-color": "rgb(139 156 196)",
        "--memory-waveform-active": "rgb(245 248 255)",
    },
    companion: {
        className: "memory-companion-wonder-constellation",
        viewBox: "0 0 260 220",
        svg: `
            <g class="constellation-lines">
                <path d="M68 142 L101 91 L139 112 L183 63 L203 128" />
                <path d="M101 91 L122 157 L139 112" />
            </g>
            <g class="constellation-stars">
                <circle cx="68" cy="142" r="4" />
                <circle cx="101" cy="91" r="3.5" />
                <circle cx="139" cy="112" r="4" />
                <circle cx="183" cy="63" r="3.5" />
                <circle cx="203" cy="128" r="4" />
                <circle cx="122" cy="157" r="3" />
            </g>
            <g class="shooting-star">
                <path d="M47 61 C73 53 94 45 116 30" />
                <circle cx="119" cy="28" r="3" />
            </g>
        `,
    },
    particles: particlesFrom("memory-companion-star", [
        ["13%", "18%", "0.12rem", 800, 6200, 0.4],
        ["81%", "20%", "0.1rem", 1600, 6800, 0.34],
        ["24%", "73%", "0.14rem", 2300, 7600, 0.36],
        ["91%", "67%", "0.1rem", 3300, 8200, 0.28],
    ]),
});

registerMemoryCompanion("poetry-notebook", {
    className: "memory-companion-layer-poetry-notebook",
    timing: { entryDelay: 1000, settleDelay: 4400, exitDuration: 1800 },
    cssVars: {
        "--memory-ambient-color": "rgb(255 220 202 / 42%)",
        "--memory-ambient-core": "rgb(255 255 255 / 64%)",
        "--memory-ambient-edge": "rgb(185 61 112 / 18%)",
        "--memory-progress-accent": "rgb(255 220 202)",
        "--memory-progress-strong": "rgb(185 61 112)",
        "--memory-progress-glow": "rgb(255 220 202 / 40%)",
        "--memory-artwork-glow": "rgb(255 220 202 / 42%)",
        "--memory-artwork-glow-soft": "rgb(255 255 255 / 62%)",
        "--memory-waveform-color": "rgb(185 61 112)",
        "--memory-waveform-active": "rgb(255 235 224)",
    },
    companion: {
        className: "memory-companion-poetry-notebook",
        viewBox: "0 0 260 220",
        svg: `
            <g class="notebook-paper">
                <path d="M65 41 L181 35 C195 34 204 43 204 57 L209 168 C210 181 201 190 187 190 L77 196 C63 197 54 188 54 174 L49 64 C48 51 56 42 65 41Z" />
                <path class="paper-lines" d="M75 76 L179 70 M76 101 L184 95 M77 126 L183 121 M78 151 L165 146" />
                <path class="paper-margin" d="M84 44 L91 193" />
            </g>
            <g class="fountain-pen">
                <path d="M154 137 L201 91 L217 107 L171 153Z" />
                <path d="M146 145 L171 153 L158 166Z" />
                <path d="M188 85 L223 50 C230 56 235 62 239 70 L205 104Z" />
                <path class="pen-line" d="M198 96 L211 109" />
            </g>
            <g class="ink-bloom">
                <path d="M105 159 C117 149 137 153 142 166 C134 176 113 175 105 159Z" />
                <path d="M98 164 C109 169 120 169 131 165" />
            </g>
        `,
    },
    particles: particlesFrom("memory-companion-ink-speck", [
        ["28%", "31%", "0.12rem", 900, 6200, 0.24],
        ["73%", "69%", "0.1rem", 1900, 7000, 0.2],
        ["43%", "76%", "0.14rem", 3100, 7800, 0.18],
    ]),
});

registerMemoryCompanion("final-keepsake", {
    className: "memory-companion-layer-final-keepsake",
    timing: { entryDelay: 1060, settleDelay: 5000, exitDuration: 2000 },
    cssVars: {
        "--memory-ambient-color": "rgb(255 220 202 / 46%)",
        "--memory-ambient-core": "rgb(255 247 235 / 70%)",
        "--memory-ambient-edge": "rgb(230 216 255 / 18%)",
        "--memory-progress-accent": "rgb(255 220 202)",
        "--memory-progress-strong": "rgb(185 61 112)",
        "--memory-progress-glow": "rgb(255 220 202 / 46%)",
        "--memory-artwork-glow": "rgb(255 220 202 / 48%)",
        "--memory-artwork-glow-soft": "rgb(255 255 255 / 64%)",
        "--memory-waveform-color": "rgb(185 61 112)",
        "--memory-waveform-active": "rgb(255 240 230)",
    },
    companion: {
        className: "memory-companion-final-keepsake",
        viewBox: "0 0 260 220",
        svg: `
            <g class="keepsake-halo">
                <path d="M79 102 C82 66 105 44 136 45 C168 46 190 72 188 106 C186 141 160 162 127 160 C96 158 77 135 79 102Z" />
            </g>
            <g class="keepsake-lantern">
                <path class="lantern-cap" d="M104 72 C115 62 148 61 159 72 L153 84 L110 84Z" />
                <path class="lantern-glass" d="M103 84 L160 84 L153 159 C140 168 119 168 107 159Z" />
                <path class="lantern-flame" d="M132 124 C119 111 123 91 138 80 C135 99 153 106 144 124 C141 132 133 135 132 124Z" />
                <path class="lantern-base" d="M101 158 C116 170 144 170 160 158 L154 177 L108 177Z" />
                <path class="lantern-handle" d="M108 72 C111 43 153 43 157 72" />
            </g>
            <g class="keepsake-ribbon">
                <path d="M91 179 C107 188 124 190 137 184 C151 177 164 179 178 190" />
            </g>
        `,
    },
    particles: particlesFrom("memory-companion-firefly", [
        ["20%", "40%", "0.16rem", 1000, 7000, 0.34, "0.5rem", "-0.5rem"],
        ["80%", "35%", "0.12rem", 2200, 7600, 0.28, "-0.45rem", "-0.55rem"],
        ["69%", "76%", "0.14rem", 3400, 8200, 0.3, "-0.3rem", "-0.45rem"],
        ["29%", "72%", "0.1rem", 4600, 9000, 0.22, "0.35rem", "-0.4rem"],
    ]),
});

export const initMemoryCompanion = (player, track) => {
    const config = resolveCompanionConfig(track);
    const host = player.closest("[data-track-page]") ?? player;

    if (!config || !host || host.querySelector("[data-memory-companion]")) {
        return;
    }

    const timers = [];
    const layer = createLayer(config);
    host.append(layer);

    host.dataset.memoryCompanionTheme = config.id;
    player.dataset.memoryCompanionTheme = config.id;
    host.classList.add("has-memory-companion");
    player.classList.add("has-memory-companion");

    applyCssVars([host, player], config.cssVars);

    player.addEventListener("memory-player:play", () => {
        clearTimers(timers);
        setState(host, player, "is-memory-playing");
        scheduleSettle(host, player, timers, config.timing.settleDelay);
    });

    player.addEventListener("memory-player:preview", () => {
        clearTimers(timers);
        setState(host, player, "is-memory-previewing");
        scheduleSettle(host, player, timers, config.timing.settleDelay);
    });

    player.addEventListener("memory-player:pause", () => {
        clearTimers(timers);
        if (host.classList.contains("is-memory-playing") || host.classList.contains("is-memory-settled")) {
            setState(host, player, "is-memory-paused");
        }
    });

    player.addEventListener("memory-player:ended", () => {
        clearTimers(timers);
        setState(host, player, "is-memory-ending");
        timers.push(window.setTimeout(() => {
            setState(host, player, null);
        }, config.timing.exitDuration));
    });
};
