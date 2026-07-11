"""Generate print-ready QR assets for the 12 For Ashika memories."""

from pathlib import Path

import qrcode
from PIL import Image, ImageDraw
from qrcode.constants import ERROR_CORRECT_H


OUTPUT_DIRECTORY = Path(__file__).parent
BASE_URL = "https://forashika.love/qr/{}/"
TRACK_IDS = range(1, 13)
ERROR_CORRECTION = ERROR_CORRECT_H
QUIET_ZONE_MODULES = 8
PIXELS_PER_MODULE = 64


def create_qr_matrix(url):
    qr = qrcode.QRCode(
        error_correction=ERROR_CORRECTION,
        box_size=1,
        border=QUIET_ZONE_MODULES,
    )
    qr.add_data(url)
    qr.make(fit=True)
    return qr.get_matrix()


def save_png(matrix, path):
    modules = len(matrix)
    size = modules * PIXELS_PER_MODULE
    image = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)

    for row, values in enumerate(matrix):
        for column, is_black in enumerate(values):
            if is_black:
                left = column * PIXELS_PER_MODULE
                top = row * PIXELS_PER_MODULE
                draw.rectangle(
                    (left, top, left + PIXELS_PER_MODULE - 1, top + PIXELS_PER_MODULE - 1),
                    fill=(0, 0, 0, 255),
                )

    image.save(path, "PNG", optimize=True)


def save_svg(matrix, path):
    modules = len(matrix)
    commands = []

    for row, values in enumerate(matrix):
        for column, is_black in enumerate(values):
            if is_black:
                commands.append(f"M{column} {row}h1v1h-1z")

    path.write_text(
        "\n".join(
            [
                '<?xml version="1.0" encoding="UTF-8"?>',
                f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {modules} {modules}" width="{modules}" height="{modules}" shape-rendering="crispEdges">',
                f'  <path fill="#000000" d="{" ".join(commands)}"/>',
                "</svg>",
                "",
            ]
        ),
        encoding="utf-8",
    )


def main():
    for track_id in TRACK_IDS:
        matrix = create_qr_matrix(BASE_URL.format(track_id))
        save_png(matrix, OUTPUT_DIRECTORY / f"track-{track_id}.png")
        save_svg(matrix, OUTPUT_DIRECTORY / f"track-{track_id}.svg")


if __name__ == "__main__":
    main()
