import 'package:flutter/foundation.dart';

import 'package:rollbound/data/repositories/film_roll_repository.dart';
import 'package:rollbound/data/repositories/session_repository.dart';
import 'package:rollbound/domain/models/camera.dart';
import 'package:rollbound/domain/models/film_roll.dart';
import 'package:rollbound/domain/models/roll_action.dart';

/// The rolls and cameras as last read, the search over the rolls, and the
/// actions on them.
class RollsViewModel extends ChangeNotifier {
  RollsViewModel({
    required this._repository,
    required this._session,
    required this._now,
  });

  final FilmRollRepository _repository;
  final SessionRepository _session;
  final DateTime Function() _now;
  List<FilmRoll>? _all;
  List<Camera>? _cameras;
  Future<List<Camera>>? _camerasRead;
  bool _fetchingCameras = false;
  bool _fetching = false;
  String _search = '';
  bool _disposed = false;

  /// Null until a read succeeds, which is not the same as empty.
  List<FilmRoll>? get all => _all == null ? null : List.unmodifiable(_all!);

  /// Null until the cameras are read: not knowing is not having none.
  List<Camera>? get cameras => _cameras;
  bool? get ownsCamera => _cameras?.any((camera) => camera.owned);
  bool get fetchingCameras => _fetchingCameras;
  bool get fetching => _fetching;
  String get search => _search;
  DateTime get today => _now();

  /// Signing in restored an archived account.
  bool get restored => _session.restored;

  set search(String value) {
    _search = value;
    _notify();
  }

  List<FilmRoll> inTab(String tab) => [
    for (final roll in _all ?? const <FilmRoll>[])
      if (tab == 'all' || roll.status == tab) roll,
  ];

  List<FilmRoll> matchesInTab(String tab) => [
    for (final roll in inTab(tab))
      if (roll.matches(_search)) roll,
  ];

  FilmRoll? roll(String id) => _all?.where((roll) => roll.id == id).firstOrNull;

  /// False when the rolls could not be read; what was read before stays.
  Future<bool> load() async {
    _fetching = true;
    _notify();
    var read = false;
    // Not awaited: the rolls do not wait for the cameras.
    final cameras = _camerasRead = _repository.fetchCameras();
    _fetchingCameras = true;
    cameras.then(
      (read) {
        if (cameras != _camerasRead) return;
        _cameras = read;
        _fetchingCameras = false;
        _notify();
      },
      onError: (_) {
        if (cameras != _camerasRead) return;
        _fetchingCameras = false;
        _notify();
      },
    );
    try {
      _all = await _repository.fetchAll();
      read = true;
    } catch (_) {
      // No connection, or an answer that is not a roll list.
    }
    _fetching = false;
    _notify();
    return read;
  }

  /// Records an action against the version of the roll shown. Null when it is
  /// recorded. Otherwise the rolls are read again, so that a retry, or an answer
  /// that was lost, is never mistaken for a change made elsewhere.
  Future<ActionFailure?> act(String rollId, ActionInput input) async {
    final version = roll(rollId)!.version;
    ActionFailure? failure;
    try {
      failure = await _repository.act(rollId, version, input);
    } catch (_) {
      failure = (problem: ActionProblem.unconfirmed, fields: const <String>{});
    }
    final read = await load();
    if (failure == null) return null;
    final latest = roll(rollId);
    if (!read || latest == null || latest.version == version) return failure;
    if (input.isRecordedOn(latest)) return null;
    return (problem: ActionProblem.changed, fields: const <String>{});
  }

  void _notify() {
    if (!_disposed) notifyListeners();
  }

  @override
  void dispose() {
    _disposed = true;
    super.dispose();
  }
}
