import 'package:flutter/foundation.dart';

import 'package:rollbound/data/repositories/film_roll_repository.dart';
import 'package:rollbound/data/repositories/film_stock_repository.dart';
import 'package:rollbound/data/repositories/gear_repository.dart';
import 'package:rollbound/data/repositories/session_repository.dart';
import 'package:rollbound/domain/models/camera.dart';
import 'package:rollbound/domain/models/film_roll.dart';
import 'package:rollbound/domain/models/film_stock.dart';
import 'package:rollbound/domain/models/lab.dart';
import 'package:rollbound/domain/models/lens.dart';
import 'package:rollbound/domain/models/new_rolls.dart';
import 'package:rollbound/domain/models/roll_action.dart';
import 'package:rollbound/domain/models/scanner.dart';

/// A list that a form chooses from, as last read.
class _Choices<T> {
  List<T>? list;
  bool fetching = false;
}

/// The rolls and cameras as last read, the search over the rolls, and the
/// actions on them.
class RollsViewModel extends ChangeNotifier {
  RollsViewModel({
    required this._repository,
    required this._stockRepository,
    required this._gearRepository,
    required this._session,
    required this._now,
  });

  final FilmRollRepository _repository;
  final FilmStockRepository _stockRepository;
  final GearRepository _gearRepository;
  final SessionRepository _session;
  final DateTime Function() _now;
  List<FilmRoll>? _all;
  List<Camera>? _cameras;
  Future<List<Camera>>? _camerasRead;
  bool _fetchingCameras = false;
  bool _fetching = false;
  // When each was read, while what is shown is the phone's copy of it.
  DateTime? _rollsSavedAt;
  DateTime? _camerasSavedAt;
  final _labs = _Choices<Lab>();
  final _lenses = _Choices<Lens>();
  final _stocks = _Choices<FilmStock>();
  final _scanners = _Choices<Scanner>();
  String _search = '';
  bool _disposed = false;

  /// Null until a read succeeds, which is not the same as empty.
  List<FilmRoll>? get all => _all == null ? null : List.unmodifiable(_all!);

  /// Null until the cameras are read: not knowing is not having none.
  List<Camera>? get cameras => _cameras;
  bool? get ownsCamera => _cameras?.any((camera) => camera.owned);
  bool get fetchingCameras => _fetchingCameras;
  bool get fetching => _fetching;

  /// When the oldest saved data shown was read; null when the rolls and cameras
  /// are the latest the server answered.
  DateTime? get savedCopyReadAt => _all == null
      ? null
      : switch ((_rollsSavedAt, _camerasSavedAt)) {
          (final rolls?, final cameras?) =>
            cameras.isBefore(rolls) ? cameras : rolls,
          (final rolls, final cameras) => rolls ?? cameras,
        };

  /// Null until the labs are read, which only the processing forms ask for.
  List<Lab>? get labs => _labs.list;
  bool get fetchingLabs => _labs.fetching;

  /// Null until the lenses are read, which only the Load form asks for.
  List<Lens>? get lenses => _lenses.list;
  bool get fetchingLenses => _lenses.fetching;

  /// Null until the stocks are read, which only Add rolls asks for.
  List<FilmStock>? get stocks => _stocks.list;
  bool get fetchingStocks => _stocks.fetching;

  /// Null until the scanners are read, which only Add scan asks for.
  List<Scanner>? get scanners => _scanners.list;
  bool get fetchingScanners => _scanners.fetching;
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
    // What the phone keeps shows while the server is asked, or cannot be.
    if (_all == null) {
      if (_repository.saved() case final kept?) {
        _all = kept.list;
        _rollsSavedAt = kept.readAt;
      }
    }
    if (_cameras == null) {
      if (_gearRepository.savedCameras() case final kept?) {
        _cameras = kept.list;
        _camerasSavedAt = kept.readAt;
      }
    }
    _notify();
    var read = false;
    // Not awaited: the rolls do not wait for the cameras.
    final cameras = _camerasRead = _gearRepository.fetchCameras();
    _fetchingCameras = true;
    cameras.then(
      (list) {
        if (cameras != _camerasRead) return;
        _cameras = list;
        _camerasSavedAt = null;
        _fetchingCameras = false;
        _notify();
      },
      onError: (_) {
        if (cameras != _camerasRead) return;
        _camerasSavedAt = _gearRepository.savedCameras()?.readAt;
        _fetchingCameras = false;
        _notify();
      },
    );
    try {
      _all = await _repository.fetchAll();
      _rollsSavedAt = null;
      read = true;
    } catch (_) {
      // No connection, or an answer that is not a roll list.
      _rollsSavedAt = _repository.saved()?.readAt;
    }
    _fetching = false;
    _notify();
    return read;
  }

  Future<void> loadLabs() => _load(_labs, _repository.fetchLabs);
  Future<void> loadLenses() => _load(_lenses, _gearRepository.fetchLenses);
  Future<void> loadStocks() => _load(_stocks, _stockRepository.fetchAll);

  Future<void> loadScanners() => _load(_scanners, _repository.fetchScanners);

  /// What was read before stays when the choices cannot be read again.
  Future<void> _load<T>(
    _Choices<T> choices,
    Future<List<T>> Function() fetch,
  ) async {
    choices.fetching = true;
    // Told after a gap, as a screen asks while it is being built.
    await null;
    _notify();
    try {
      choices.list = await fetch();
    } catch (_) {
      // No connection, or an answer that is not such a list.
    }
    choices.fetching = false;
    _notify();
  }

  /// Adds rolls In stock. [triedIds] are the IDs of this and every earlier try.
  /// Null when the rolls are added. Otherwise they are read again, as for [act].
  Future<ActionFailure?> add(NewRolls input, List<String> triedIds) async {
    ActionFailure? failure;
    try {
      failure = await _repository.add(input);
    } catch (_) {
      failure = _failed(ActionProblem.unconfirmed);
    }
    if (failure != null) return _settleAdd(input, triedIds, failure);
    await load();
    return null;
  }

  /// Reads whether an add with an unknown result was recorded. It sends nothing.
  Future<ActionFailure?> checkAdd(NewRolls input, List<String> triedIds) =>
      _settleAdd(input, triedIds, _failed(ActionProblem.unchanged));

  Future<ActionFailure?> _settleAdd(
    NewRolls input,
    List<String> triedIds,
    ActionFailure failure,
  ) async {
    if (!await load()) {
      return switch (failure.problem) {
        ActionProblem.unchanged ||
        ActionProblem.alreadyAdded => _failed(ActionProblem.unconfirmed),
        _ => failure,
      };
    }
    final added = [
      for (final roll in _all!)
        if (triedIds.contains(roll.id)) roll,
    ];
    if (added.isEmpty) return failure;
    final recorded =
        added.length == input.ids.length &&
        added.every(
          (roll) => input.ids.contains(roll.id) && input.isRecordedOn(roll),
        );
    return recorded ? null : _failed(ActionProblem.alreadyAdded);
  }

  /// Records an action against the version of the roll shown. Null when it is
  /// recorded. Otherwise the rolls are read again, so that an answer that was
  /// lost is never mistaken for a change made elsewhere.
  Future<ActionFailure?> act(String rollId, ActionInput input) async {
    final version = roll(rollId)!.version;
    ActionFailure? failure;
    try {
      failure = await _repository.act(rollId, version, input);
    } catch (_) {
      failure = _failed(ActionProblem.unconfirmed);
    }
    if (failure != null) return _settle(rollId, version, input, failure);
    await load();
    return null;
  }

  /// Reads whether an [input] sent against [version], with an unknown result,
  /// was recorded. It sends nothing.
  Future<ActionFailure?> check(String rollId, int version, ActionInput input) =>
      _settle(rollId, version, input, _failed(ActionProblem.unchanged));

  /// What the roll, read again, says about a [failure].
  Future<ActionFailure?> _settle(
    String rollId,
    int version,
    ActionInput input,
    ActionFailure failure,
  ) async {
    if (!await load()) {
      // Without a read, neither a change nor its absence can be claimed.
      return switch (failure.problem) {
        ActionProblem.changed ||
        ActionProblem.unchanged => _failed(ActionProblem.unconfirmed),
        _ => failure,
      };
    }
    final latest = roll(rollId);
    if (latest == null || latest.version == version) return failure;
    // shortcut: compared with the last input only. A request that the server
    // applies after a check found nothing is then not matched to its own entries.
    if (input.isRecordedOn(latest)) return null;
    return _failed(ActionProblem.changed);
  }

  ActionFailure _failed(ActionProblem problem) =>
      (problem: problem, fields: const <String>{});

  void _notify() {
    if (!_disposed) notifyListeners();
  }

  @override
  void dispose() {
    _disposed = true;
    super.dispose();
  }
}
