# Project Memory — For Ashika ❤️

This document serves as the architectural blueprint and state-of-the-project memory for **For Ashika**. It is designed to allow future developers or AI systems to instantly grasp the system architecture, file dependencies, routing, and design principles without having to analyze the entire codebase from scratch.

---

## 1. Project Overview & Design Philosophy

**For Ashika** (`forashika.love`) is a private, bespoke, interactive digital music album built as a companion to a physical printed magazine for Ashika's birthday. 

### Core Emotions
* **Cute, Cozy, Romantic, Playful, Premium, and Personal.**
* It is **not** a typical landing page or portfolio. It should feel like opening a beautifully wrapped handcrafted gift.
* The absolute focus is on Ashika's singing voice, her poetry, and shared memories.

### Visual Identity & Language
* **Colors**: Soft baby pink gradients, clean white glassomorphic cards, rose gold/deep rose texts, and lavender/peach highlights. No dark themes or sterile UI.
* **Layouts**: High-contrast, large rounded corners (20px to 32px), friendly typography, and decorative floating ornaments (pixel cats, stars, bows, flowers, sparkles, hearts).
* **Tone**: Soft micro-interactions and organic floating animations. No aggressive, fast, or industrial transitions.

---

## 2. Folder Structure

The project maintains a clean separation of static structural templates, runtime modular JS libraries, and asset directories.

```text
/ (Project Root)
│
├── assets/                     # Localized static resources
│   ├── css/                    # Page-specific layout overrides
│   │   ├── style.css           # Landing page layout (Pixel Cat walk-in)
│   │   ├── album.css           # Grid, track card states & hover effects
│   │   ├── scanner.css         # QR frame, camera buttons & alignment
│   │   └── track.css           # Presentation of full-screen track pages
│   ├── fonts/                  # Locally hosted web fonts (Inter & Playfair Display)
│   ├── audio/                  # Personal voice notes (.mp3, 320kbps)
│   │   ├── ashika-normalized/  # Voice tracks recorded by Ashika (1.mp3 to 11.mp3)
│   │   └── shryesh-normalized/ # Voice tracks recorded by Shryesh (12.mp3)
│   └── images/                 # Image repository (webp preferred, png for transparent UI)
│       ├── covers/             # Artwork matching tracks 1-12 (1.jpg to 12.jpg)
│       └── ui/                 # Flat/Pixel decorations (hearts, bows, sparkles, stars)
│
├── components/                 # Reusable UI markup fragments
│   ├── audio-player.html       # Shared Music Player markup skeleton
│   ├── background.html         # [Empty] Reserved for global background particles
│   ├── footer.html             # [Empty] Shared footer template
│   ├── header.html             # [Empty] Shared header navigation
│   └── loading-screen.html     # [Empty] Shared transition loader
│
├── css/                        # Global style architecture files
│   ├── main.css                # Style variables, base resets & typography definitions
│   ├── components.css          # Core button classes, cards & base player styling
│   ├── animations.css          # Core visual library of utility animation helper classes
│   ├── gallery.css             # [Empty] Reserved for gallery feature
│   ├── qr.css                  # [Empty] Styles for physical qr printout guidelines
│   └── timeline.css            # [Empty] Shared timeline assets
│
├── data/                       # Config files & database mocks
│   ├── tracks.json             # Single source of truth for track profiles
│   ├── playlist.json           # [Empty] Reserved for playlist grouping configurations
│   ├── settings.json           # [Empty] Site settings
│   ├── site.json               # [Empty] Layout details
│   └── theme.json              # [Empty] Extended custom theme configuration
│
├── js/                         # Modular Javascript engine (ES6 Modules)
│   ├── tracks.js               # Data Access Object fetching and serving track details
│   ├── audio.js                # Core controller powering the custom audio player
│   ├── album.js                # Page controller rendering the track list grid
│   ├── app.js                  # [Empty] Future main entry script
│   ├── animations.js           # [Empty] Complex script-based decorations
│   ├── gallery.js              # [Empty] Gallery controller
│   ├── qr.js                   # [Empty] QR scanner engine
│   ├── timeline.js             # [Empty] Memory timeline controller
│   └── utils.js                # [Empty] Shared helper routines
│
├── qr/                         # Physical directories serving as QR routing paths
│   ├── track-page.js           # Shared bootloader injecting players into subfolders
│   ├── 1/ to 12/index.html     # Identical dynamic pages loading specific Track IDs
│   └── 13/index.html           # Placeholder track page (Requires upgrade)
│
├── templates/                  # Empty skeleton template layouts
│   ├── layouts/base.html       # [Empty] Baseline layout
│   └── qr/track.html           # [Empty] Baseline track layout
│
├── index.html                  # Landing Page / Gift Opening Gate
├── album.html                  # Complete Album Track-Grid Page
└── scanner.html                # QR Scanner Hub (Magazine companion entrance)
```

---

## 3. Navigation & Routing Architecture

To keep hosting overhead minimal, the routing uses a **physical flat directory layout** mapped to SEO-friendly paths.

### User Paths
* **Root `/`** (maps to `index.html`): The initial entry. Contains the Pixel Cat animation. When completed, click navigates to `/scanner.html`.
* **Scanner `/scanner.html`**: A transitional interface reminding the user of the physical magazine. Allows them to jump straight to `/album.html` or trigger a camera capture simulation.
* **Album `/album.html`**: The grid navigation listing tracks 1-12. Clicking a track card routes the browser to its directory at `/qr/{track_id}/`.
* **QR Chapter `/qr/{track_id}/`** (maps to `/qr/{track_id}/index.html`): Matches the destination of the printed QR codes inside the magazine.

### Dynamic Track Bootloader (`qr/track-page.js`)
Instead of copying a heavy audio playback script across 13 different directories, each `/qr/{id}/index.html` file acts as a lightweight host:
1. The HTML declares its track identifier: `<main class="track-page" data-track-id="1">` and includes the script `<script type="module" src="../track-page.js"></script>`.
2. `track-page.js` parses the `data-track-id` on mount.
3. It queries the central `tracks.js` utility for matching song profiles.
4. It performs an asynchronous `fetch()` to retrieve `components/audio-player.html`.
5. It inserts the clean player template into the host container `<div class="track-page-player-host">`.
6. It configures titles, background brandings, and audio source pathways.
7. Finally, it initializes the main music controller (`js/audio.js`).

---

## 4. Reusable Music Player Architecture

The music player is entirely custom-coded (no third-party widgets, no frameworks, no Bootstrap) to support Ashika's aesthetic.

### Components
* **Artwork View**: Displays the custom track image. When playing, a floating CSS animation is triggered (`music-player-artwork-float`).
* **Waveform Animation**: Built with 12 inline spans (`waveform-bar`). On `.is-playing`, a staggered CSS keyframe (`music-player-waveform`) triggers scale shifts to simulate an active sound wave.
* **Seek System**: Uses an invisible native `<input type="range">` overlaid on top of custom styled divs (`music-player-progress` and `-progress-fill`). This ensures complete keyboard accessibility and smooth, native drag-to-seek physics.

### State Controller (`js/audio.js`)
* Uses a private **`WeakMap`** (`playerState`) containing state mappings (`audio`, `currentTime`, `durationTime`, `handle`, `progress`, `seek`, `toggle`) keyed by player DOM nodes. This prevents variable leakage and allows multiple players to live concurrently without collision.
* Hooks into native HTML5 `<audio>` events:
  * `loadedmetadata`: Populates track durations on sliders and tags.
  * `timeupdate`: Advances sliders and adjusts bar-fill offsets linearly.
  * `play`/`pause`: Appends or drops `.is-playing` on the player container to toggle cover floats, waveform shakes, and icon states.
  * `ended`: Automatically resets timestamps back to `0:00`.
  * `seeking`/`seeked`: Animates track thumb handles scaling outwards on scrub.

---

## 5. Central Data Engine (`data/tracks.json`)

The single database file of track records is formatted as an array of structured JSON objects.

### Object Specification
```json
{
  "id": 1,
  "title": "Kal Chaudhvin Ki Raat Thi",
  "artist": "Ashika",
  "coverImage": "assets/images/covers/1.jpg",
  "audioFile": "assets/audio/ashika-normalized/1.mp3",
  "type": "song",
  "theme": "rose"
}
```

### Property Dictionary
* `id` *(number)*: Direct match to physical QR subfolders.
* `title` *(string)*: Display name.
* `artist` *(string)*: Recorded artist (`Ashika` or `Shryesh`).
* `coverImage` & `audioFile` *(string)*: Webpath locations from the project root.
* `type` *(string)*: Custom filters (`song` | `poem` | `special`).
* `theme` *(string)*: Visual branding template class mapped to body background styles (`rose` | `blush` | `lavender` | `peach`).

---

## 6. CSS Architecture

Styles are decoupled to enforce clean scaling, responsive design, and global theme cohesion.

### CSS Manifest
1. **`css/main.css`**: Design tokens and root setup. Declares color maps, spacing metrics (`--space-1` to `--space-24`), rounded radius levels (`--radius-xs` to `--radius-pill`), box-shadow depths, typography structures (Playfair Display for titles, Inter for details), and baseline mobile-first helpers.
2. **`css/components.css`**: Base classes for generic buttons (`.button-primary`, `.button-secondary`, `.button-cta`), cards (`.card`, `.glass-card`), and structural blocks of the reusable `.music-player`.
3. **`css/animations.css`**: Comprehensive library of utility movement presets. Nothing animates unless explicitly requested via utility classes (e.g., `.animate-float`, `.animate-glow`, `.animate-bounce`).
4. **`assets/css/`**: Direct view styling overrides. Separated into `style.css` (index), `album.css` (album layout), `scanner.css` (scanner frame animations), and `track.css` (presentation styling of track routes).

---

## 7. Animation Presets & Design Rules

Animations keep the interface feeling fluid and alive.

### Motion Tokens
* **Standard Easing (`--ease-standard`)**: `cubic-bezier(0.2, 0.8, 0.2, 1)` for soft, natural deceleration.
* **Spring Easing (`--ease-bounce`)**: `cubic-bezier(0.34, 1.56, 0.64, 1)` for bouncy physical clicks and entrances.

### Keyframes Catalog
* **Drifting Grids (`landing-background-drift`, `album-background-drift`, `track-page-background-drift`)**: Creates slow, continuous offset movements of background grids.
* **Ambient Glows (`album-ambient-glow`, `scanner-ambient-glow`)**: Continuous soft scaling and translations of background radial gradients to simulate shifting lights.
* **Floating (`landing-decoration-float`, `album-decoration-float`)**: Smooth vertical oscillations of hearts, flowers, and pixel blocks.
* **Pixel Cat Intro**: Chains movements together (`cat-walk-in`, `cat-settle`, `cat-tail-sway`, and `cat-step`) to animate a walking retro kitten.

### Accessibility Safeguard
Every styling document enforces strict respect for user settings:
```css
@media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
        scroll-behavior: auto !important;
        animation-duration: 1ms !important;
        animation-iteration-count: 1 !important;
        transition-duration: 1ms !important;
    }
}
```
If reduced motion is checked in OS preferences, all animations are instantaneously bypassed, and logic routines immediately unlock navigation button states.

---

## 8. Naming Conventions

* **Files**: All lowercase, hyphen-separated names (`audio-player.html`, `track-page.js`, `style.css`).
* **Directories**: Single words or hyphenated lists (`assets`, `components`, `css`, `js`, `qr`).
* **HTML/CSS classes**: Standard BEM-lite model with clear prefixes (`.button-primary`, `.track-card`, `.music-player-toggle`).
* **Data Hooks**: Direct decoupling of JS functionality using explicit `data-` attributes (`data-music-player`, `data-track-id`, `data-album-grid`, `data-camera-button`).

---

## 9. Future Roadmap & Known TODOs

### Completed Milestones
- [x] Repository and directory scaffold setup.
- [x] Cloudflare hosting configuration & custom SSL routing.
- [x] Fully functional core data service layer (`js/tracks.js`).
- [x] Dynamic modular player system (`js/audio.js` + `components/audio-player.html`).
- [x] Responsive album tracklist engine (`js/album.js` + `album.html`).
- [x] Pixel Cat walking intro (`assets/js/script.js` + `index.html`).
- [x] Static scan helper view (`scanner.html`).

### Priority Implementations Needed

#### 1. QR Route 13 Cleanup
* **Issue**: The page `/qr/13/index.html` is an unstyled, plain boilerplate file:
  ```html
  <h1>QR $_</h1>
  ```
* **Required**: Rebuild it to use the standardized dynamic structure of chapters 1-12, linking correctly to `qr/track-page.js` and including track metadata in `tracks.json`.

#### 2. The Easter Egg (Hidden Heart Interaction)
* **Goal**: A secret system triggered by a hidden visual element that unlocks Bonus Track 14 and credits after exactly 13 clicks.
* **Required Design**:
  - Add a small hidden visual target (e.g., a tiny heart) somewhere in the persistent headers or background elements.
  - Implement a simple script (`js/animations.js` or `js/utils.js`) to keep a click count in memory.
  - Upon reaching exactly 13 clicks, trigger a custom transition, revealing an exclusive credits interface, a private personal note from Shreyash, and Track 14.

#### 3. Real Camera Scanner Integration (`scanner.html`)
* **Issue**: The "Open Camera" trigger in `assets/js/scanner.js` currently pops up a text note saying *"Camera integration coming soon"*.
* **Required**: Integrate a lightweight browser camera QR capture utility (e.g., using `jsQR` or an accessible video feedback capture) to allow real-time magazine scanning.

#### 4. Component Layout Cleanups
* **Issue**: Multiple structural shell files are created but completely blank.
* **Required**: Write global frameworks inside:
  - `components/header.html`
  - `components/footer.html`
  - `components/background.html` (for floating flower/heart background canvas streams)
  - `components/loading-screen.html` (for custom transition wipes)

#### 5. Sibling Data Cleanups
* **Required**: Populate empty json data models inside:
  - `data/site.json`
  - `data/theme.json`
  - `data/settings.json`
