import 'package:flutter/foundation.dart';

import 'package:rollbound/data/repositories/film_roll_repository.dart';
import 'package:rollbound/data/repositories/session_repository.dart';
import 'package:rollbound/domain/models/film_roll.dart';

/// The rolls as last read, and the search over them.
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
  bool? _ownsCamera;
  Future<bool>? _camerasRead;
  bool _fetching = false;
  String _search = '';
  bool _disposed = false;

  /// Null until a read succeeds, which is not the same as empty.
  List<FilmRoll>? get all => _all == null ? null : List.unmodifiable(_all!);

  /// Null until the cameras are read: not knowing is not having none.
  bool? get ownsCamera => _ownsCamera;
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
    final cameras = _camerasRead = _repository.ownsCamera();
    cameras.then((owns) {
      if (cameras != _camerasRead) return;
      _ownsCamera = owns;
      _notify();
    }, onError: (_) {});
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

  void _notify() {
    if (!_disposed) notifyListeners();
  }

  @override
  void dispose() {
    _disposed = true;
    super.dispose();
  }
}
