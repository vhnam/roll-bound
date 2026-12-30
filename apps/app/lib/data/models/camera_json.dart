import 'package:rollbound/domain/models/camera.dart';

// The fields the app reads of `cameraSchema`, in packages/contracts.

Camera cameraFromJson(Map<String, dynamic> json) => Camera(
  id: json['id'] as String,
  title: json['nickname'] as String? ?? '${json['brand']} ${json['model']}',
  format: json['format'] as String,
  favorite: json['favorite'] as bool,
  owned: json['ownership'] == 'owned',
  interchangeable: json['lensType'] == 'interchangeable',
  mountId: json['mountId'] as String?,
);
