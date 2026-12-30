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
    required List<String> listedFormats,
  }) : formats = listedFormats.isNotEmpty
           ? listedFormats
           : motionPicture
           ? _motionPictureFormats
           : _stillFormats;

  final String id, brand, name;
  final bool personal, archived, motionPicture;

  /// The formats a roll can have: those listed, or all of the family's.
  final List<String> formats;
}
