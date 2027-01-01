import 'package:rollbound/data/models/film_roll_json.dart';
import 'package:rollbound/domain/models/new_rolls.dart';

// The fields the app sends of `createFilmRollsSchema`, in packages/contracts.
// The status is left out: it is In stock.

Map<String, Object?> newRollsToJson(NewRolls input) => {
  'ids': input.ids,
  'filmStockId': input.filmStockId,
  'format': input.format,
  'exposureCapacity': input.exposureCapacity,
  'expiryYear': input.expiryYear,
  'expiryMonth': input.expiryMonth,
  'source': input.source,
  'purchasePrice': switch (input.purchasePrice) {
    final price? => {'amount': price.amount, 'currency': price.currency},
    null => null,
  },
};

/// The entries of a kept add.
NewRolls newRollsFromJson(Map<String, dynamic> body) => NewRolls(
  ids: (body['ids'] as List).cast<String>(),
  filmStockId: body['filmStockId'] as String,
  format: body['format'] as String,
  exposureCapacity: body['exposureCapacity'] as int?,
  expiryYear: body['expiryYear'] as int?,
  expiryMonth: body['expiryMonth'] as int?,
  source: body['source'] as String?,
  purchasePrice: moneyFromJson(body['purchasePrice']),
);
