import 'package:rollbound/domain/models/lab.dart';

// The fields the app uses of `labListItemSchema`, in packages/contracts.

Lab labFromJson(Map<String, dynamic> json) => Lab(
  id: json['id'] as String,
  name: json['name'] as String,
  personal: json['scope'] == 'personal',
  favorite: json['favorite'] as bool,
  archived: json['status'] == 'archived',
  permanentlyClosed: json['operatingStatus'] == 'permanentlyClosed',
  processes: (json['developmentProcesses'] as List?)?.cast<String>(),
  pushPull: json['pushPull'] as String,
  city: json['city'] as String?,
  country: json['country'] as String?,
  scannerIds: {
    for (final scanner in json['scanners'] as List? ?? const [])
      (scanner as Map)['id'] as String,
  },
  defaultScannerId: json['defaultScannerId'] as String?,
);
