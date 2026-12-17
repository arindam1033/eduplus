
from pathlib import Path
import io
import zipfile
import requests

ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "data"
DATA_DIR.mkdir(parents=True, exist_ok=True)

URL = "https://archive.ics.uci.edu/static/public/320/student+performance.zip"


def find_csv(zip_file):
    """Find student-mat.csv directly or inside a nested ZIP."""
    for name in zip_file.namelist():
        if Path(name).name.lower() == "student-mat.csv":
            return zip_file.read(name)

        if name.lower().endswith(".zip"):
            try:
                nested_bytes = zip_file.read(name)
                with zipfile.ZipFile(io.BytesIO(nested_bytes)) as nested:
                    for nested_name in nested.namelist():
                        if Path(nested_name).name.lower() == "student-mat.csv":
                            return nested.read(nested_name)
            except zipfile.BadZipFile:
                continue

    return None


def main():
    print("Downloading UCI Student Performance dataset...")

    response = requests.get(
        URL,
        timeout=60,
        headers={"User-Agent": "Mozilla/5.0"}
    )
    response.raise_for_status()

    with zipfile.ZipFile(io.BytesIO(response.content)) as archive:
        csv_data = find_csv(archive)

    if csv_data is None:
        raise FileNotFoundError(
            "student-mat.csv not found, even inside nested ZIP files."
        )

    output = DATA_DIR / "student-mat.csv"
    output.write_bytes(csv_data)

    print("Dataset downloaded successfully!")
    print(f"Saved at: {output}")


if __name__ == "__main__":
    main()
