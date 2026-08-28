from scnz_pipeline.diff import compute_diff, reconcile_soft_deletes
from scnz_pipeline.models import Asset, AssetSource, AssetType


def _asset(i: str, lng=174.7, lat=-36.85, active=True) -> Asset:
    return Asset(
        id=i,
        type=AssetType.spot_camera,
        lng=lng,
        lat=lat,
        region="Auckland",
        source=AssetSource.nzta,
        is_active=active,
    )


def _prev(assets):
    return [a.model_dump(mode="json") for a in assets]


def test_no_previous_snapshot_does_not_halt():
    diff = compute_diff(None, [_asset("a"), _asset("b")])
    assert diff.halt is False


def test_large_disappearance_halts():
    previous = _prev([_asset(str(i)) for i in range(100)])
    current = [_asset("0")]  # 99% gone
    diff = compute_diff(previous, current)
    assert diff.halt is True
    assert diff.disappeared == 99


def test_small_change_does_not_halt():
    previous = _prev([_asset(str(i)) for i in range(100)])
    current = [_asset(str(i)) for i in range(98)]  # 2% gone
    diff = compute_diff(previous, current)
    assert diff.halt is False


def test_soft_delete_carries_missing_assets_as_inactive():
    previous = _prev([_asset("a"), _asset("b")])
    current = [_asset("a")]
    merged = reconcile_soft_deletes(previous, current)
    by_id = {m.id: m for m in merged}
    assert by_id["a"].is_active is True
    assert by_id["b"].is_active is False
