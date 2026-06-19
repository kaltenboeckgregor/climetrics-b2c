"""
Crop all NetCDF files in b2c/data for multiple countries.

Source layout (examples):
- b2c/data/Near-surface air temperature/ssp126/*.nc
- b2c/data/Precipitation/ssp585/*.nc

Output layout:
- b2c/data/<country>/<var_key>/{original_stem}_{country}.nc

Countries: Austria, Germany, Switzerland (simple bounding boxes).
"""

from __future__ import annotations

import os
from pathlib import Path
from typing import Dict, Iterable, Tuple

import xarray as xr

BASE = Path(__file__).resolve().parent.parent / "data"

COUNTRIES: Dict[str, Dict[str, Tuple[float, float]]] = {
    "austria": {"lat": (46.0, 50.0), "lon": (9.0, 18.0)},
    "germany": {"lat": (47.0, 55.5), "lon": (5.0, 16.0)},
    "switzerland": {"lat": (45.5, 48.5), "lon": (5.0, 11.0)},
}

SCENS = ("ssp126", "ssp245", "ssp585")

# (subfolder name, variable folder name)
DATA_GROUPS: Iterable[Tuple[str, str]] = (
    ("Daily maximum near-surface air temperature", "tasmax"),
    ("Daily minimum near-surface air temperature", "tasmin"),
    ("Near-surface air temperature", "tas"),
    ("Near-surface air temperature - Monatsbasis", "tas-monthly"),
    ("Near-surface specific humidity", "huss"),
    ("Near-surface wind speed", "sfcWind"),
    ("Precipitation", "pr"),
)


def _detect_lat_lon(ds: xr.Dataset) -> Tuple[str, str]:
    lat = "lat" if "lat" in ds.coords else ("latitude" if "latitude" in ds.coords else None)
    lon = "lon" if "lon" in ds.coords else ("longitude" if "longitude" in ds.coords else None)
    if lat is None or lon is None:
        raise ValueError("lat/lon coordinates not found")
    return lat, lon


def _oriented_slice(values, bounds: Tuple[float, float]):
    start, end = bounds
    if values[0] > values[-1]:
        # descending coordinate
        start, end = end, start
    return slice(start, end)


def crop_file(src: Path, bbox: Dict[str, Tuple[float, float]], out_path: Path) -> None:
    ds = xr.open_dataset(src)
    try:
        lat_name, lon_name = _detect_lat_lon(ds)
        lat_slice = _oriented_slice(ds[lat_name].values, bbox["lat"])
        lon_slice = _oriented_slice(ds[lon_name].values, bbox["lon"])
        dsc = ds.sel({lat_name: lat_slice, lon_name: lon_slice})
        enc = {v: {"zlib": True, "complevel": 4} for v in dsc.data_vars}
        out_path.parent.mkdir(parents=True, exist_ok=True)
        dsc.to_netcdf(out_path, encoding=enc)
        print(f"Wrote {out_path} -> shapes {[{k:int(v) for k,v in dsc.sizes.items()}]}")
    finally:
        ds.close()


def main():
    print(f"Base input: {BASE}")
    for country, bbox in COUNTRIES.items():
        for group, var_key in DATA_GROUPS:
            in_group = BASE / group
            if not in_group.exists():
                print(f"Skip missing group {in_group}")
                continue
            for scen in SCENS:
                scen_dir = in_group / scen
                if not scen_dir.exists():
                    continue
                for src in scen_dir.glob("*.nc"):
                    stem = src.stem
                    out_dir = BASE / country / var_key
                    out_path = out_dir / f"{stem}_{country}.nc"
                    if out_path.exists():
                        print(f"Skip existing {out_path}")
                        continue
                    try:
                        crop_file(src, bbox, out_path)
                    except Exception as exc:
                        print(f"!! Failed {src} -> {out_path}: {exc}")


if __name__ == "__main__":
    main()
