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
