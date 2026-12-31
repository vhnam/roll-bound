import 'package:rollbound/data/models/film_roll_json.dart';
import 'package:rollbound/data/models/lab_json.dart';
import 'package:rollbound/data/models/new_rolls_json.dart';
import 'package:rollbound/data/models/roll_action_json.dart';
import 'package:rollbound/data/models/scanner_json.dart';
import 'package:rollbound/data/repositories/roll_queue.dart';
import 'package:rollbound/data/repositories/saved_copy.dart';
import 'package:rollbound/data/services/api_client.dart';
import 'package:rollbound/domain/models/film_roll.dart';
import 'package:rollbound/domain/models/lab.dart';
import 'package:rollbound/domain/models/new_rolls.dart';
import 'package:rollbound/domain/models/roll_action.dart';
import 'package:rollbound/domain/models/scanner.dart';

/// The account's film rolls on the server, and the labs and scanners that their forms choose from.
class FilmRollRepository {
  FilmRollRepository(this._api, this._copy, this.queue);

  final ApiClient _api;
  final SavedCopy _copy;

  /// The changes not yet confirmed by the server.
  final RollQueue queue;

  /// Newest first. Sends the pending changes on the way. Throws when the rolls
  /// cannot be read.
  Future<List<FilmRoll>> fetchAll() async {
    final rolls = [...await queue.sync()];
    _sortNewestFirst(rolls);
    return rolls;
  }

  /// The rolls as last read on this phone, with the pending changes applied.
  Copied<FilmRoll>? saved() {
    final changed = queue.changedRolls;
    final kept = _copy.saved(
      Collection.rolls,
      (json) => filmRollFromJson(changed[json['id']] ?? json),
    );
    if (kept != null) _sortNewestFirst(kept.list);
    return kept;
  }

  void _sortNewestFirst(List<FilmRoll> rolls) => rolls.sort(
    (first, second) => second.createdAt.compareTo(first.createdAt),
  );

  /// Active public labs and all of the account's own. Throws when they cannot
  /// be read.
  Future<List<Lab>> fetchLabs() =>
      _copy.fetch(Collection.labs, '/api/labs', labFromJson);

  /// [fetchLabs] as last read on this phone.
  Copied<Lab>? savedLabs() => _copy.saved(Collection.labs, labFromJson);

  /// Public scanner models and the account's own, archived ones too. Throws
  /// when they cannot be read.
  Future<List<Scanner>> fetchScanners() =>
      _copy.fetch(Collection.scanners, '/api/scanners', scannerFromJson);

  /// [fetchScanners] as last read on this phone.
  Copied<Scanner>? savedScanners() =>
      _copy.saved(Collection.scanners, scannerFromJson);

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
    return failureFromResponse(response);
  }
}
