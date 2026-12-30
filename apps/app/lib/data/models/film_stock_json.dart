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
    manufacturer: json['manufacturer'] as String?,
    filmType: json['filmType'] as String?,
    boxIso: (json['boxIso'] as Map?)?['label'] as String?,
    originalStock: switch (json['originalStock']) {
      final Map<String, dynamic> original => (
        id: original['id'] as String,
        title: '${original['brand']} ${original['name']}',
      ),
      _ => null,
    },
    processes: [
      for (final item in json['processRecommendations'] as List? ?? const [])
        (
          process: (item as Map)['process'] as String,
          shootingIso: item['recommendedShootingIso'] as int?,
        ),
    ],
    colorBalance: json['colorBalance'] as String? ?? 'unspecified',
    productionStatus: json['productionStatus'] as String? ?? 'unknown',
    description: json['description'] as String?,
    productWebsite: json['productWebsite'] as String?,
    listedFormats: [
      ...(json[motionPicture ? 'motionPictureFormats' : 'formats'] as List)
          .cast<String>(),
    ],
  );
}
