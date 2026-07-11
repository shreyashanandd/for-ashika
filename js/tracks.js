const tracksUrl = new URL("../data/tracks.json", import.meta.url);

let tracksRequest;

export const getTracks = async () => {
    if (!tracksRequest) {
        tracksRequest = fetch(tracksUrl)
            .then((response) => {
                if (!response.ok) {
                    throw new Error(`Unable to load tracks: ${response.status}`);
                }

                return response.json();
            });
    }

    return tracksRequest;
};

export const getTrackById = async (id) => {
    const tracks = await getTracks();
    return tracks.find((track) => track.id === Number(id));
};

export const getAssetUrl = (assetPath) => new URL(assetPath, new URL("../", import.meta.url)).href;
