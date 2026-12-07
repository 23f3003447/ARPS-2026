from pathlib import Path
import shutil


def setup_uploads():
    # =========================
    # CREATE ALL REQUIRED DIRS
    # =========================
    paths = [
        "private_uploads/participant/passports",
        "uploads/participant/photos",
        "uploads/participant/visas",
        "uploads/volunteer/passports",
        "uploads/volunteer/photos",
        "uploads/volunteer/visas",
        "uploads/accompanying/passports",
        "uploads/accompanying/photos",
        "uploads/accompanying/visas",
    ]

    for p in paths:
        Path(p).mkdir(parents=True, exist_ok=True)

    # =========================
    # COPY DEFAULT IMAGE
    # =========================
    files_to_copy = [
        ("static/visa_lead_photo.jpg", "uploads/volunteer/photos/visa_lead_photo.jpg"),
        ("static/admin1_photo.jpg", "uploads/volunteer/photos/admin1_photo.jpg"),
        ("static/admin2_photo.jpg", "uploads/volunteer/photos/admin2_photo.jpg"),
    ]

    for src_path, dst_path in files_to_copy:
        src = Path(src_path)
        dst = Path(dst_path)

        if src.exists() and not dst.exists():
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy(src, dst)

    print("✅ Uploads setup complete")