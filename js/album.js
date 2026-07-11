import { getAssetUrl, getTracks } from "./tracks.js";

const grid = document.querySelector("[data-album-grid]");
const status = document.querySelector("[data-album-status]");

const createTrackCard = (track) => {
    const card = document.createElement("a");
    card.className = "album-card track-card";
    card.href = `qr/${track.id}/`;

    const artwork = document.createElement("span");
    artwork.className = "track-artwork";

    const image = document.createElement("img");
    image.src = getAssetUrl(track.coverImage);
    image.alt = "";
    image.loading = "lazy";
    artwork.append(image);

    const body = document.createElement("span");
    body.className = "track-card-body";

    const details = document.createElement("span");
    details.className = "track-card-details";

    const title = document.createElement("span");
    title.className = "album-card-title";
    title.textContent = track.title;

    const artist = document.createElement("span");
    artist.className = "album-card-meta";
    artist.textContent = track.artist;

    const playIcon = document.createElement("span");
    playIcon.className = "track-play-icon";
    playIcon.setAttribute("aria-hidden", "true");

    details.append(title, artist);
    body.append(details, playIcon);
    card.append(artwork, body);
    return card;
};

const renderAlbum = async () => {
    if (!grid) {
        return;
    }

    try {
        const tracks = await getTracks();
        grid.replaceChildren(...tracks.map(createTrackCard));

        if (status) {
            status.textContent = "";
        }
    } catch (error) {
        if (status) {
            status.textContent = "The album could not be loaded. Please try again.";
        }

        console.error(error);
    }
};

renderAlbum();
