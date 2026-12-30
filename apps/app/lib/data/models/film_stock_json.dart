import 'package:rollbound/domain/models/film_stock.dart';

// The fields the app reads of `filmStockSchema`, in packages/contracts.

FilmStock filmStockFromJson(Map<String, dynamic> json) {
  final motionPicture = json['formatFamily'] == 'motionPicture';
  return FilmStock(
    id: json['id'] as String,
    brand: json['brand'] as String,
    name: json['name'] as String,
    personal: json['scope'] == 'personal',
    archived: json['status'] == 'archived',
    motionPicture: motionPicture,
    listedFormats: [
      ...(json[motionPicture ? 'motionPictureFormats' : 'formats'] as List)
          .cast<String>(),
    ],
  );
}
