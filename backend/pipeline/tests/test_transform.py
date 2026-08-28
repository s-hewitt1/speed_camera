from scnz_pipeline.geo import in_nz_bounds
from scnz_pipeline.models import AssetType, Segment
from scnz_pipeline.sources import (
    load_gazette_corridors,
    load_nslr_limits,
    load_nzta_cameras,
)
from scnz_pipeline.transform import (
    transform_cameras,
    transform_corridors,
    weighted_limit_kmh,
)


def test_weighted_limit_single_and_multi():
    assert weighted_limit_kmh([Segment(length_m=4889, speed_limit_kmh=80)]) == 80
    multi = [
        Segment(length_m=1000, speed_limit_kmh=100),
        Segment(length_m=1000, speed_limit_kmh=50),
    ]
    assert round(weighted_limit_kmh(multi), 2) == 66.67


def test_gazette_nztm_transform_lands_in_nz(fixtures_dir):
    corridors = transform_corridors(load_gazette_corridors(fixtures_dir))
    golden = next(c for c in corridors if c.nzta_ref == "E000001")
    assert in_nz_bounds(golden.entry_lng, golden.entry_lat)
    assert in_nz_bounds(golden.exit_lng, golden.exit_lat)
    # Endpoints round-trip back to the source WGS84 coordinates.
    assert abs(golden.entry_lng - 174.71) < 1e-4
    assert abs(golden.entry_lat - -36.40) < 1e-4
    assert golden.weighted_limit_kmh == 80
    assert golden.total_length_m == 4889
    # Corridor runs roughly north.
    assert golden.heading_deg < 10 or golden.heading_deg > 350


def test_camera_type_mapping_and_nslr_attach(fixtures_dir):
    assets = transform_cameras(load_nzta_cameras(fixtures_dir), load_nslr_limits(fixtures_dir))
    by_id = {a.id: a for a in assets}
    assert by_id["nzta-1001"].type is AssetType.spot_camera
    assert by_id["nzta-1002"].type is AssetType.red_light_camera
    assert by_id["nzta-1003"].type is AssetType.avg_speed_zone
    # Matakana avg-speed point picks up the 80 km/h NSLR limit.
    assert by_id["nzta-1003"].speed_limit_kmh == 80
