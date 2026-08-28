from scnz_pipeline.models import Asset, AssetSource, AssetType
from scnz_pipeline.sources import load_nslr_limits, load_nzta_cameras
from scnz_pipeline.transform import transform_cameras
from scnz_pipeline.validate import validate_assets


def test_clean_assets_have_no_errors(fixtures_dir):
    assets = transform_cameras(load_nzta_cameras(fixtures_dir), load_nslr_limits(fixtures_dir))
    assert validate_assets(assets) == []


def test_out_of_bounds_is_flagged():
    bad = Asset(
        id="x",
        type=AssetType.spot_camera,
        lng=2.35,  # Paris, not NZ
        lat=48.85,
        region="Nowhere",
        source=AssetSource.nzta,
    )
    errors = validate_assets([bad])
    assert any("out of NZ bounds" in e for e in errors)


def test_implausible_speed_limit_is_flagged():
    bad = Asset(
        id="y",
        type=AssetType.spot_camera,
        lng=174.7,
        lat=-36.85,
        region="Auckland",
        speed_limit_kmh=250,
        source=AssetSource.nzta,
    )
    errors = validate_assets([bad])
    assert any("implausible speed limit" in e for e in errors)
