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

  /// As `RollQueue.attention`.
  List<AttentionChange> get attention => _repository.queue.attention;

  /// As `RollQueue.discard`.
  Future<bool> discardChange(String id) => _repository.queue.discard(id);

  /// Whether the rolls shown are what the server last answered.
  bool get rollsCurrent =>
      !_rolls.fetching && _rolls.list != null && _rolls.savedAt == null;

  bool unsent(String rollId) => _repository.queue.unsent(rollId);

  /// As `RollQueue.stopped`, for the last [act] that was an unload.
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
      for (final roll in _rolls.list!)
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
    // Unload goes through the queue, which works with no connection.
    if (input is UnloadInput) {
      return _repository.queue.record(rollId, version, input);
    }
    // The rest is sent at once, so what is pending has to go first.
    final earlier = _repository.queue.unsentBefore(
      rollId,
      input is LoadInput ? input.cameraId : null,
    );
    if (earlier.isNotEmpty) await load();
    // Such a change waits for the photographer, and nothing may overtake it.
    if (attention.any((change) => change.rollId == rollId)) {
      return _failed(ActionProblem.needsAttention);
    }
    if (_repository.queue.holds(earlier)) {
      return _failed(ActionProblem.earlierPending);
    }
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
