import 'package:flutter/foundation.dart';

import 'package:rollbound/data/repositories/film_roll_repository.dart';
import 'package:rollbound/data/repositories/film_stock_repository.dart';
import 'package:rollbound/data/repositories/gear_repository.dart';
import 'package:rollbound/data/repositories/saved_copy.dart';
import 'package:rollbound/data/repositories/session_repository.dart';
import 'package:rollbound/domain/models/camera.dart';
import 'package:rollbound/domain/models/film_roll.dart';
import 'package:rollbound/domain/models/film_stock.dart';
import 'package:rollbound/domain/models/lab.dart';
import 'package:rollbound/domain/models/lens.dart';
import 'package:rollbound/domain/models/new_rolls.dart';
import 'package:rollbound/domain/models/roll_action.dart';
import 'package:rollbound/domain/models/scanner.dart';
import 'package:rollbound/ui/core/copied_list.dart';

/// The earliest of the times; null when none is one.
DateTime? oldest(Iterable<DateTime?> times) => times.nonNulls.fold(
  null,
  (first, time) => first == null || time.isBefore(first) ? time : first,
);

/// The rolls and the lists that forms choose from as last read, the search over the rolls, and the
/// actions on them.
class RollsViewModel extends ChangeNotifier {
  RollsViewModel({
    required this._repository,
    required this._stockRepository,
    required this._gearRepository,
    required this._session,
    required this._now,
  }) {
    _repository.queue.addListener(_notify);
  }

  final FilmRollRepository _repository;
  final FilmStockRepository _stockRepository;
  final GearRepository _gearRepository;
  final SessionRepository _session;
  final DateTime Function() _now;
  late final _rolls = CopiedList(
    _repository.fetchAll,
    _repository.saved,
    _notify,
  );
  late final _cameras = CopiedList(
    _gearRepository.fetchCameras,
    _gearRepository.savedCameras,
    _notify,
  );
  late final _lenses = CopiedList(
    _gearRepository.fetchLenses,
    _gearRepository.savedLenses,
    _notify,
  );
  late final _stocks = CopiedList(
    _stockRepository.fetchAll,
    _stockRepository.saved,
    _notify,
  );
  late final _labs = CopiedList(
    _repository.fetchLabs,
    _repository.savedLabs,
    _notify,
  );
  late final _scanners = CopiedList(
    _repository.fetchScanners,
    _repository.savedScanners,
    _notify,
  );
  String _search = '';
  bool _disposed = false;
  List<FilmRoll>? _shown;

  /// The rolls as last read, with the pending changes applied.
  List<FilmRoll>? get _withPending => _rolls.list == null
      ? null
      : _shown ??= _repository.saved()?.list ?? _rolls.list;

  int get pendingCount => _repository.queue.unsentCount;
  Set<String> get pendingRolls => _repository.queue.unsentRollIds;

  /// As `RollQueue.review`.
  List<KeptChange> get attention => _repository.queue.review;

  /// As `RollQueue.heldByRemoval` and `rollBefore`.
  List<KeptChange> heldByRemoval(String id) =>
      _repository.queue.heldByRemoval(id);
  FilmRoll? rollBefore(String changeId, String rollId) =>
      _repository.queue.rollBefore(changeId, rollId);

  /// As `RollQueue.undoable` and `undo`.
  List<KeptChange> get undoable => _repository.queue.undoable;
  Future<UndoResult> undoChange(String id) => _repository.queue.undo(id);

  /// As `RollQueue.discard`.
  Future<bool> discardChange(String id) => _repository.queue.discard(id);

  /// Whether the rolls shown are what the server last answered.
  bool get rollsCurrent =>
      !_rolls.fetching && _rolls.list != null && _rolls.savedAt == null;

  bool unsent(String rollId) => _repository.queue.unsent(rollId);

  /// As `RollQueue.stopped`, for the last [act] or [add].
  ActionProblem? get changeStopped => _repository.queue.stopped;

  /// Pending changes may be kept on the phone that cannot be read.
  bool get pendingUnreadable => _repository.queue.unreadable;

  /// Null until a read succeeds, which is not the same as empty.
  List<FilmRoll>? get all =>
      _withPending == null ? null : List.unmodifiable(_withPending!);

  /// Null until the cameras are read: not knowing is not having none.
  List<Camera>? get cameras => _cameras.list;
  bool? get ownsCamera => cameras?.any((camera) => camera.owned);
  bool get fetchingCameras => _cameras.fetching;
  bool get fetching => _rolls.fetching;

  /// When the oldest saved data shown was read; null when the rolls and cameras
  /// are the latest the server answered.
  DateTime? get savedCopyReadAt =>
      _rolls.list == null ? null : oldest([_rolls.savedAt, _cameras.savedAt]);

  /// The lists that were never read, so that the forms cannot offer them.
  List<Collection> get missingChoices => [
    for (final (name, choices) in [
      (Collection.cameras, _cameras),
      (Collection.lenses, _lenses),
      (Collection.stocks, _stocks),
      (Collection.labs, _labs),
      (Collection.scanners, _scanners),
    ])
      if (choices.list == null && !choices.fetching) name,
  ];

  /// Null until the labs are read.
  List<Lab>? get labs => _labs.list;
  DateTime? get labsSavedAt => _labs.savedAt;
  bool get fetchingLabs => _labs.fetching;

  /// Null until the lenses are read.
  List<Lens>? get lenses => _lenses.list;
  DateTime? get lensesSavedAt => _lenses.savedAt;
  bool get fetchingLenses => _lenses.fetching;

  /// Null until the stocks are read.
  List<FilmStock>? get stocks => _stocks.list;
  DateTime? get stocksSavedAt => _stocks.savedAt;
  bool get fetchingStocks => _stocks.fetching;

  /// Null until the scanners are read.
  List<Scanner>? get scanners => _scanners.list;
  DateTime? get scannersSavedAt => _scanners.savedAt;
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
    for (final roll in _withPending ?? const <FilmRoll>[])
      if (tab == 'all' || roll.status == tab) roll,
  ];

  List<FilmRoll> matchesInTab(String tab) => [
    for (final roll in inTab(tab))
      if (roll.matches(_search)) roll,
  ];

  FilmRoll? roll(String id) =>
      _withPending?.where((roll) => roll.id == id).firstOrNull;

  /// Reads every list. False when the rolls could not be read; the copy, or
  /// what was read before, stays.
  Future<bool> load() {
    final read = _rolls.load();
    // Not awaited: the rolls do not wait for the other lists.
    loadCameras();
    loadLenses();
    loadStocks();
    loadLabs();
    loadScanners();
    return read;
  }

  Future<void> loadCameras() => _cameras.load();
  Future<void> loadLenses() => _lenses.load();
  Future<void> loadStocks() => _stocks.load();
  Future<void> loadLabs() => _labs.load();
  Future<void> loadScanners() => _scanners.load();

  /// Adds rolls In stock, on the server or, with no connection, on this phone.
  /// Null when they are kept.
  Future<ActionFailure?> add(NewRolls input, FilmStock stock) =>
      _repository.queue.recordAdd(input, stock);

  /// As `RollQueue.stopWaiting`.
  void stopWaiting() => _repository.queue.stopWaiting();

  /// Records an action against the version of the roll shown, on the server or,
  /// with no connection, on this phone. Null when it is kept.
  Future<ActionFailure?> act(String rollId, ActionInput input) =>
      _repository.queue.record(rollId, roll(rollId)!.version, input);

  void _notify() {
    _shown = null;
    if (!_disposed) notifyListeners();
  }

  @override
  void dispose() {
    _repository.queue.removeListener(_notify);
    _disposed = true;
    super.dispose();
  }
}
