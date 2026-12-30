import 'dart:convert';

import 'package:http/http.dart' as http;

import 'package:rollbound/data/models/film_stock_json.dart';
import 'package:rollbound/data/services/api_client.dart';
import 'package:rollbound/domain/models/film_stock.dart';

/// The film stocks the account sees. It only reads them.
class FilmStockRepository {
  FilmStockRepository(this._api);

  final ApiClient _api;

  /// Every stock, the account's archived ones too. Throws when they cannot be
  /// read.
  Future<List<FilmStock>> fetchAll() async => [
    for (final json in await _read('/api/film-stocks') as List)
      filmStockFromJson(json as Map<String, dynamic>),
  ];

  /// One stock, archived catalog ones too. Throws when it cannot be read.
  Future<FilmStock> fetch(String id) async => filmStockFromJson(
    await _read('/api/film-stocks/$id') as Map<String, dynamic>,
  );

  Future<Object?> _read(String path) async {
    final response = await _api.get(path);
    if (response.statusCode != 200) throw http.ClientException(path);
    return jsonDecode(utf8.decode(response.bodyBytes));
  }
}
