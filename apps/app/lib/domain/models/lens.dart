import 'package:rollbound/domain/models/camera.dart';
import 'package:rollbound/domain/models/film_roll.dart';
import 'package:rollbound/domain/models/gear.dart';

class Lens with OwnedGear {
  Lens({
    required this.id,
    required this.brand,
    required this.model,
    required this.focalMinMm,
    required this.focalMaxMm,
    required this.maxApertureWide,
    this.maxApertureTele,
    this.nickname,
    this.serialNumber,
    this.mountName,
    this.apertures = const [],
    this.purchaseDate,
    this.purchasePrice,
    this.condition,
    this.notes,
    required this.mountId,
    required this.favorite,
    required this.owned,
  });

  @override
  final String id, brand, model;
  @override
  final String? nickname;
  @override
  final String? serialNumber;
  final String? mountName;

  /// The markings on the aperture ring, which may be none.
  final List<num> apertures;

  @override
  final String? purchaseDate, condition, notes;
  @override
  final Money? purchasePrice;
  final num focalMinMm, focalMaxMm, maxApertureWide;

  /// Set for a zoom whose maximum aperture narrows.
  final num? maxApertureTele;

  @override
  String get serialNumbers => serialNumber ?? '';

  /// Null for Other, which matches no camera.
  final String? mountId;
  @override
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
