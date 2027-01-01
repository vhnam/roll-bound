import 'dart:convert';

import 'package:http/http.dart' as http;

import 'package:rollbound/data/models/film_stock_json.dart';
import 'package:rollbound/data/repositories/saved_copy.dart';
import 'package:rollbound/data/services/api_client.dart';
import 'package:rollbound/domain/models/collection.dart';
import 'package:rollbound/domain/models/film_stock.dart';

/// The film stocks the account sees. It only reads them.
class FilmStockRepository {
  FilmStockRepository(this._api, this._copy);

  final ApiClient _api;
  final SavedCopy _copy;

  /// Every stock, the account's archived ones too. Throws when they cannot be
  /// read.
  Future<List<FilmStock>> fetchAll() =>
      _copy.fetch(Collection.stocks, '/api/film-stocks', filmStockFromJson);

  /// [fetchAll] as last read on this phone.
  Copied<FilmStock>? saved() =>
      _copy.saved(Collection.stocks, filmStockFromJson);

  /// One stock, archived catalog ones too. Throws when it cannot be read.
  Future<FilmStock> fetch(String id) async {
    final path = '/api/film-stocks/$id';
    final response = await _api.get(path);
    if (response.statusCode != 200) throw http.ClientException(path);
    return filmStockFromJson(
      jsonDecode(utf8.decode(response.bodyBytes)) as Map<String, dynamic>,
    );
  }
}
