/// The contract's `STILL_FILM_FORMATS` and `MOTION_PICTURE_FILM_FORMATS`.
const _stillFormats = ['135', '120', '110', '127', 'sheet'];
const _motionPictureFormats = [
  '8mm',
  'Super 8',
  '16mm',
  'Super 16',
  '35mm',
  'Super 35',
  '65mm',
];

class FilmStock {
  FilmStock({
    required this.id,
    required this.brand,
    required this.name,
    required this.personal,
    required this.archived,
    required this.motionPicture,
    required this.listedFormats,
    this.manufacturer,
    this.filmType,
    this.boxIso,
    this.originalStock,
    this.processes = const [],
    this.colorBalance = 'unspecified',
    this.productionStatus = 'unknown',
    this.description,
    this.productWebsite,
  }) : formats = listedFormats.isNotEmpty
           ? listedFormats
           : motionPicture
           ? _motionPictureFormats
           : _stillFormats;

  final String id, brand, name;
  final bool personal, archived, motionPicture;
  final String colorBalance, productionStatus;
  final String? description, productWebsite;
  bool get discontinued => productionStatus == 'discontinued';

  /// The stock this one was repackaged or respooled from, when known.
  final ({String id, String title})? originalStock;

  /// The recommended development processes, each with its shooting ISO if any.
  final List<({String process, int? shootingIso})> processes;

  /// Null when not recorded. [boxIso] is the label printed on the box.
  final String? manufacturer, filmType, boxIso;

  /// The formats recorded for the stock, which may be none.
  final List<String> listedFormats;

  /// The formats a roll can have: those listed, or all of the family's.
  final List<String> formats;

  /// Each field on its own, ignoring case and extra spaces, as on the web.
  bool matches(String search) {
    final needle = _normalize(search);
    return [
      brand,
      name,
      ?manufacturer,
    ].any((field) => _normalize(field).contains(needle));
  }

  static String _normalize(String value) =>
      value.trim().toLowerCase().replaceAll(RegExp(r'\s+'), ' ');
}
