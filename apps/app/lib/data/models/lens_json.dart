import 'package:rollbound/data/models/film_roll_json.dart';
import 'package:rollbound/domain/models/lens.dart';

// The fields the app reads of `lensSchema`, in packages/contracts.

Lens lensFromJson(Map<String, dynamic> json) => Lens(
  id: json['id'] as String,
  brand: json['brand'] as String,
  model: json['model'] as String,
  nickname: json['nickname'] as String?,
  serialNumber: json['serialNumber'] as String?,
  mountName: json['mountName'] as String?,
  focalMinMm: json['focalMinMm'] as num,
  focalMaxMm: json['focalMaxMm'] as num,
  maxApertureWide: json['maxApertureWide'] as num,
  maxApertureTele: json['maxApertureTele'] as num?,
  apertures: (json['apertures'] as List).cast<num>(),
  purchaseDate: json['purchaseDate'] as String?,
  purchasePrice: moneyFromJson(json['purchasePrice']),
  condition: json['condition'] as String?,
  notes: json['notes'] as String?,
  mountId: json['mountId'] as String?,
  favorite: json['favorite'] as bool,
  owned: json['ownership'] == 'owned',
);
