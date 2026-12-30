import 'package:rollbound/domain/models/camera.dart';

class Lens {
  Lens({
    required this.id,
    required this.title,
    required this.mountId,
    required this.favorite,
    required this.owned,
  });

  final String id, title;

  /// Null for Other, which matches no camera.
  final String? mountId;
  final bool favorite, owned;

  bool fits(Camera camera) =>
      camera.mountId != null && mountId == camera.mountId;
}

/// The most lenses that one loading records.
const maxLoadedLenses = 20;

/// The web's `lensOptions`: the owned lenses with [camera]'s mount, then
/// favorites. Other mounts are listed on request, or when the camera's mount is
/// unknown.
List<Lens> lensChoices(
  List<Lens> lenses,
  Camera camera, {
  required bool otherMounts,
  required Set<String> chosen,
}) {
  final listed = [
    for (final lens in lenses)
      if (lens.owned &&
          (otherMounts ||
              camera.mountId == null ||
              lens.fits(camera) ||
              chosen.contains(lens.id)))
        lens,
  ];
  // Picked in four passes, which keeps the server's order within each.
  return [
    for (final fits in [true, false])
      for (final favorite in [true, false])
        for (final lens in listed)
          if (lens.fits(camera) == fits && lens.favorite == favorite) lens,
  ];
}
