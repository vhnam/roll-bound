import 'package:rollbound/domain/models/film_roll.dart';

/// What a photographer enters to add rolls In stock.
class NewRolls {
  const NewRolls({
    required this.ids,
    required this.filmStockId,
    required this.format,
    required this.exposureCapacity,
    required this.expiryYear,
    required this.expiryMonth,
    required this.source,
    required this.purchasePrice,
  });

  /// One for each roll, the same on every retry.
  final List<String> ids;
  final String filmStockId, format;
  final int? exposureCapacity, expiryYear, expiryMonth;
  final String? source;
  final Money? purchasePrice;

  /// Whether a roll read back holds these entries.
  bool isRecordedOn(FilmRoll roll) =>
      roll.filmStockId == filmStockId &&
      roll.format == format &&
      roll.exposureCapacity == exposureCapacity &&
      roll.expiryYear == expiryYear &&
      roll.expiryMonth == expiryMonth &&
      roll.source == source &&
      roll.purchasePrice == purchasePrice;
}
