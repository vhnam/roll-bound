import 'package:rollbound/domain/models/film_roll.dart';
import 'package:rollbound/domain/models/gear.dart';

/// The roll format of a camera format: a camera's “35mm” is a roll's “135”.
String rollFormatOf(String cameraFormat) =>
    cameraFormat == '35mm' ? '135' : cameraFormat;

/// The lens that is part of a camera.
typedef BuiltInLens = ({
  String name,
  List<num> apertures,
  num focalMinMm,
  num focalMaxMm,
  num maxApertureWide,
  num? maxApertureTele,
  String? serialNumber,
});

class Camera with OwnedGear {
  Camera({
    required this.id,
    required this.brand,
    required this.model,
    this.nickname,
    this.serialNumber,
    this.mountName,
    this.builtInLens,
    this.loaded = false,
    this.shutterSpeeds = const [],
    this.hasBulb = false,
    this.hasTime = false,
    this.purchaseDate,
    this.purchasePrice,
    this.condition,
    this.notes,
    required this.format,
    required this.favorite,
    required this.owned,
    required this.interchangeable,
    required this.mountId,
  });

  @override
  final String id, brand, model;
  final String format;
  @override
  final String? nickname;
  @override
  final String? serialNumber;
  final String? mountName;

  /// Null for an interchangeable camera.
  final BuiltInLens? builtInLens;

  /// Reduced fractions of a second, such as “1/125”, longest first.
  final List<String> shutterSpeeds;
  final bool hasBulb, hasTime;

  @override
  final String? purchaseDate, condition, notes;
  @override
  final Money? purchasePrice;

  /// Holds a film now.
  final bool loaded;

  @override
  String get serialNumbers =>
      [?serialNumber, ?builtInLens?.serialNumber].join(' ');
  @override
  final bool favorite, owned;

  /// Takes separate lenses, unlike a camera with a fixed one.
  final bool interchangeable;

  /// Null when unknown, and for a fixed lens.
  final String? mountId;

  /// The contract's `cameraAccepts`: a per-back or other camera takes any roll.
  bool accepts(String rollFormat) =>
      needsBackConfirmation || rollFormatOf(format) == rollFormat;

  /// The camera's format does not say what its back takes.
  bool get needsBackConfirmation => format == 'perBack' || format == 'other';
}

/// A camera that fits a roll, and the roll that already occupies it.
typedef CameraChoice = ({Camera camera, FilmRoll? loadedRoll});

/// The cameras that take [format]: owned and free ones first, and favorites
/// first within each.
List<CameraChoice> cameraChoices(
  List<Camera> cameras,
  List<FilmRoll> rolls,
  String format,
) {
  final choices = <CameraChoice>[
    for (final camera in cameras)
      if (camera.accepts(format))
        (
          camera: camera,
          loadedRoll: rolls
              .where(
                (roll) =>
                    roll.loading?.open == true &&
                    roll.loading?.cameraId == camera.id,
              )
              .firstOrNull,
        ),
  ];
  // Picked in four passes, which keeps the server's order within each.
  return [
    for (final usable in [true, false])
      for (final favorite in [true, false])
        for (final choice in choices)
          if (choice.isUsable == usable && choice.camera.favorite == favorite)
            choice,
  ];
}

extension CameraChoiceRules on CameraChoice {
  bool get isUsable => camera.owned && loadedRoll == null;
}
