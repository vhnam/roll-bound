import 'dart:convert';

import 'package:http/http.dart' as http;

import 'package:rollbound/data/models/camera_json.dart';
import 'package:rollbound/data/models/film_roll_json.dart';
import 'package:rollbound/data/models/film_stock_json.dart';
import 'package:rollbound/data/models/lab_json.dart';
import 'package:rollbound/data/models/lens_json.dart';
import 'package:rollbound/data/models/new_rolls_json.dart';
import 'package:rollbound/data/models/roll_action_json.dart';
import 'package:rollbound/data/models/scanner_json.dart';
import 'package:rollbound/data/services/api_client.dart';
import 'package:rollbound/domain/models/camera.dart';
import 'package:rollbound/domain/models/film_roll.dart';
import 'package:rollbound/domain/models/film_stock.dart';
import 'package:rollbound/domain/models/lab.dart';
import 'package:rollbound/domain/models/lens.dart';
import 'package:rollbound/domain/models/new_rolls.dart';
import 'package:rollbound/domain/models/roll_action.dart';
import 'package:rollbound/domain/models/scanner.dart';

/// The account's film rolls on the server, and the cameras, lenses, labs and
/// film stocks that their forms choose from.
class FilmRollRepository {
  FilmRollRepository(this._api);

  final ApiClient _api;

  /// Newest first. Throws when the rolls cannot be read.
  Future<List<FilmRoll>> fetchAll() async =>
      (await _fetchList('/api/film-rolls', filmRollFromJson))
        ..sort((first, second) => second.createdAt.compareTo(first.createdAt));

  /// Every camera, previously owned ones too. Throws when they cannot be read.
  Future<List<Camera>> fetchCameras() =>
      _fetchList('/api/gear/cameras', cameraFromJson);

  /// Every lens, previously owned ones too. Throws when they cannot be read.
  Future<List<Lens>> fetchLenses() =>
      _fetchList('/api/gear/lenses', lensFromJson);

  /// Active public labs and all of the account's own. Throws when they cannot
  /// be read.
  Future<List<Lab>> fetchLabs() => _fetchList('/api/labs', labFromJson);

  /// Every stock the account sees, archived ones too. Throws when they cannot
  /// be read.
  Future<List<FilmStock>> fetchStocks() =>
      _fetchList('/api/film-stocks', filmStockFromJson);

  /// One stock, archived catalog ones too. Throws when it cannot be read.
  Future<FilmStock> fetchStock(String id) async {
    final path = '/api/film-stocks/$id';
    final response = await _api.get(path);
    if (response.statusCode != 200) throw http.ClientException(path);
    return filmStockFromJson(
      jsonDecode(utf8.decode(response.bodyBytes)) as Map<String, dynamic>,
    );
  }

  /// Public scanner models and the account's own, archived ones too. Throws
  /// when they cannot be read.
  Future<List<Scanner>> fetchScanners() =>
      _fetchList('/api/scanners', scannerFromJson);

  Future<List<T>> _fetchList<T>(
    String path,
    T Function(Map<String, dynamic> json) fromJson,
  ) async {
    final response = await _api.get(path);
    if (response.statusCode != 200) throw http.ClientException(path);
    return [
      for (final json in jsonDecode(utf8.decode(response.bodyBytes)) as List)
        fromJson(json as Map<String, dynamic>),
    ];
  }

  /// Null when the server recorded the action, else why it refused. Throws when
  /// there is no answer, so that it may or may not be recorded.
  Future<ActionFailure?> act(
    String rollId,
    int expectedVersion,
    ActionInput input,
  ) => _write(
    '/api/film-rolls/$rollId/actions',
    actionToJson(input, expectedVersion),
  );

  /// As [act], for new rolls: the server adds all of them or none.
  Future<ActionFailure?> add(NewRolls input) =>
      _write('/api/film-rolls', newRollsToJson(input));

  Future<ActionFailure?> _write(String path, Map<String, Object?> json) async {
    final response = await _api.post(path, json);
    if (response.statusCode == 200 || response.statusCode == 201) return null;
    if (response.statusCode < 400 || response.statusCode >= 500) {
      throw http.ClientException('write');
    }
    final body = jsonDecode(utf8.decode(response.bodyBytes)) as Map;
    return (
      problem: switch (body['code']) {
        'STALE_VERSION' => ActionProblem.changed,
        'CAMERA_IN_USE' => ActionProblem.cameraInUse,
        'INVALID_STATUS' => ActionProblem.notAllowed,
        'INVALID_INPUT' => ActionProblem.invalid,
        'FORBIDDEN' => ActionProblem.forbidden,
        // An action's loading ID is its own, so only an add is answered this.
        'ID_IN_USE' => ActionProblem.alreadyAdded,
        // As on the web: a roll that is gone is settled by reading it again, and
        // an answer without a code does not say that nothing was written.
        'NOT_FOUND' || null => ActionProblem.unconfirmed,
        _ => ActionProblem.refused,
      },
      fields: {...?(body['fields'] as Map?)?.keys.cast<String>()},
    );
  }
}
