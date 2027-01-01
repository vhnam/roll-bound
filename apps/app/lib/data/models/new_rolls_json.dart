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

/// A roll of a pending add as `filmRollSchema` would send it, without the short
/// ID that only the server assigns.
Map<String, dynamic> pendingRoll(
  String id,
  Map<String, dynamic> body,
  Map<String, dynamic> stock,
  String createdAt,
) => {
  ...body,
  'id': id,
  'shortId': null,
  'createdAt': createdAt,
  'status': 'inStock',
  'version': 1,
  'stock': stock,
  'notes': null,
  'receivedDate': null,
  'shootingIso': null,
  'process': null,
  'developmentLabId': null,
  'developmentLabName': null,
  'selfDeveloped': false,
  'submissionDate': null,
  'pushPull': 0,
  'negativeCode': null,
  'processingNotes': null,
  'developedDate': null,
  'processingCost': null,
  'loading': null,
  'scans': <Object?>[],
};
