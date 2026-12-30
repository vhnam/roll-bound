import 'dart:convert';

import 'package:http/http.dart' as http;

import 'package:rollbound/data/models/camera_json.dart';
import 'package:rollbound/data/models/film_roll_json.dart';
import 'package:rollbound/data/services/api_client.dart';
import 'package:rollbound/domain/models/film_roll.dart';

/// The account's film rolls on the server, and the cameras that take them.
class FilmRollRepository {
  FilmRollRepository(this._api);

  final ApiClient _api;

  /// Newest first. Throws when the rolls cannot be read.
  Future<List<FilmRoll>> fetchAll() async {
    final response = await _api.get('/api/film-rolls');
    if (response.statusCode != 200) throw http.ClientException('film-rolls');
    return [
      for (final json in jsonDecode(utf8.decode(response.bodyBytes)) as List)
        filmRollFromJson(json as Map<String, dynamic>),
    ]..sort((first, second) => second.createdAt.compareTo(first.createdAt));
  }

  /// Whether a camera is owned now. Throws when the cameras cannot be read.
  Future<bool> ownsCamera() async {
    final response = await _api.get('/api/gear/cameras');
    if (response.statusCode != 200) throw http.ClientException('cameras');
    return (jsonDecode(utf8.decode(response.bodyBytes)) as List).any(
      (json) => isOwnedCameraFromJson(json as Map<String, dynamic>),
    );
  }
}
