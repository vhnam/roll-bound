import 'package:rollbound/domain/models/scanner.dart';

// The fields the app reads of `scannerSchema`, in packages/contracts.

Scanner scannerFromJson(Map<String, dynamic> json) => Scanner(
  id: json['id'] as String,
  name: json['name'] as String,
  archived: json['status'] == 'archived',
);
