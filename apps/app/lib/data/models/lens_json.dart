import 'package:rollbound/domain/models/lens.dart';

// The fields the app reads of `lensSchema`, in packages/contracts.

Lens lensFromJson(Map<String, dynamic> json) => Lens(
  id: json['id'] as String,
  title: json['nickname'] as String? ?? '${json['brand']} ${json['model']}',
  mountId: json['mountId'] as String?,
  favorite: json['favorite'] as bool,
  owned: json['ownership'] == 'owned',
);
