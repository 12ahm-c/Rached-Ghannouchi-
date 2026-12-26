from io import BytesIO
from pathlib import Path

from PIL import Image, ImageOps


ROOT = Path(__file__).resolve().parents[1]
JOBS = (
    (ROOT / "images", ROOT / "images" / "optimized", 1400, 90),
    (
        ROOT / "ressources" / "ghannouchi_all_images",
        ROOT / "ressources" / "ghannouchi_all_images" / "optimized",
        2400,
        84,
    ),
    (ROOT / "frontend" / "src" / "assets", ROOT / "frontend" / "src" / "assets" / "optimized", 1800, 86),
)
IMAGE_EXTENSIONS = {".gif", ".jpeg", ".jpg", ".png", ".webp"}
FRONTEND_ASSETS = ROOT / "frontend" / "src" / "assets" / "optimized"


def optimized_name(source: Path, output_dir: Path) -> Path:
    if output_dir == FRONTEND_ASSETS:
        return output_dir / f"{source.stem}.webp"
    return output_dir / f"{source.name}.webp"


def convert(source: Path, destination: Path, max_dimension: int, quality: int) -> tuple[int, int]:
    with Image.open(source) as opened:
        # MPO files contain a second stereo view. Browsers display the primary
        # view; the original MPO remains untouched for archival use.
        if getattr(opened, "n_frames", 1) > 1:
            opened.seek(0)
        image = ImageOps.exif_transpose(opened.copy())
        has_alpha = "A" in image.getbands() or "transparency" in image.info
        image.thumbnail((max_dimension, max_dimension), Image.Resampling.LANCZOS)
        image = image.convert("RGBA" if has_alpha else "RGB")
        buffer = BytesIO()
        image.save(buffer, format="WEBP", quality=quality, method=5)

    payload = buffer.getvalue()
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_bytes(payload)
    return source.stat().st_size, len(payload)


def main() -> None:
    total_original = 0
    total_optimized = 0
    total_count = 0
    for source_dir, output_dir, max_dimension, quality in JOBS:
        count = original_bytes = optimized_bytes = 0
        for source in sorted(source_dir.iterdir()):
            if not source.is_file() or source.suffix.lower() not in IMAGE_EXTENSIONS:
                continue
            destination = optimized_name(source, output_dir)
            original_size, optimized_size = convert(source, destination, max_dimension, quality)
            original_bytes += original_size
            optimized_bytes += optimized_size
            count += 1
        saving = (1 - optimized_bytes / original_bytes) * 100 if original_bytes else 0
        print(
            f"{source_dir.relative_to(ROOT)}: {count} images, "
            f"{original_bytes / 1048576:.1f} MiB -> {optimized_bytes / 1048576:.1f} MiB "
            f"({saving:.1f}% smaller)"
        )
        total_count += count
        total_original += original_bytes
        total_optimized += optimized_bytes

    saving = (1 - total_optimized / total_original) * 100 if total_original else 0
    print(
        f"Total: {total_count} images, {total_original / 1048576:.1f} MiB -> "
        f"{total_optimized / 1048576:.1f} MiB ({saving:.1f}% smaller)"
    )


if __name__ == "__main__":
    main()
