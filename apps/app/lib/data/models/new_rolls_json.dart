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
