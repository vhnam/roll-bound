import 'package:rollbound/domain/models/camera.dart';

// The fields the app reads of `cameraSchema`, in packages/contracts.

Camera cameraFromJson(Map<String, dynamic> json) => Camera(
  id: json['id'] as String,
  brand: json['brand'] as String,
  model: json['model'] as String,
  nickname: json['nickname'] as String?,
  serialNumber: json['serialNumber'] as String?,
  mountName: json['mountName'] as String?,
  builtInLens: switch (json['builtInLens']) {
    final Map<String, dynamic> lens => (
      focalMinMm: lens['focalMinMm'] as num,
      focalMaxMm: lens['focalMaxMm'] as num,
      maxApertureWide: lens['maxApertureWide'] as num,
      maxApertureTele: lens['maxApertureTele'] as num?,
      serialNumber: lens['serialNumber'] as String?,
    ),
    _ => null,
  },
  loaded: json['loaded'] as bool,
  format: json['format'] as String,
  favorite: json['favorite'] as bool,
  owned: json['ownership'] == 'owned',
  interchangeable: json['lensType'] == 'interchangeable',
  mountId: json['mountId'] as String?,
);
