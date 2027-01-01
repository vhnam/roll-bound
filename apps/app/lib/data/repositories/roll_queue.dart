import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;

import 'package:rollbound/data/models/film_roll_json.dart';
import 'package:rollbound/data/models/new_rolls_json.dart';
import 'package:rollbound/data/models/roll_action_json.dart';
import 'package:rollbound/data/repositories/saved_copy.dart';
import 'package:rollbound/data/services/api_client.dart';
import 'package:rollbound/domain/models/collection.dart';
import 'package:rollbound/domain/models/film_roll.dart';
import 'package:rollbound/domain/models/film_stock.dart';
import 'package:rollbound/domain/models/new_id.dart';
import 'package:rollbound/domain/models/new_rolls.dart';
import 'package:rollbound/domain/models/roll_action.dart';

/// The changes recorded on this phone, and the one sync that reads the rolls and
/// sends them.
class RollQueue extends ChangeNotifier {
  RollQueue({required this._api, required this._copy});

  final ApiClient _api;
  final SavedCopy _copy;

  Future<List<FilmRoll>>? _running;
  Object? _runningFor;

  /// Counts triggers, so that a running sync goes round again for a later one.
  int _asked = 0;

  /// Being removed, so that no send takes them meanwhile.
  final _undoing = <String>{};

  /// The changes whose form is still open, and what their first try was refused.
  final _waiting = <String>{};
  final _refusals = <String, ActionFailure>{};

  /// Why the change last recorded needs attention, if it does, so that it must
  /// not be announced as recorded.
  ActionProblem? get stopped => _stopped;
  ActionProblem? _stopped;

  /// Every change not confirmed, those that need attention too.
  int get count => _copy.pending.length;
  bool get unreadable => _copy.unreadable;

  /// The changes that are not sent until discarded, oldest first: those with a
  /// problem, the later ones of their rolls, and the loads of a camera that
  /// holds another roll.
  List<KeptChange> get attention => _walk().attention;

  /// [attention], and the changes whose last answer does not say whether they
  /// were recorded, which are still sent until discarded. Oldest first.
  List<KeptChange> get review {
    final held = {for (final change in attention) change.id: change};
    return [
      for (final change in _copy.pending)
        ?held[change['id']] ??
            (change['badAnswer'] == true
                ? _kept(change, ActionProblem.badAnswer)
                : null),
    ];
  }

  /// The changes that Undo can remove, oldest first: never attempted, and not
  /// held.
  List<KeptChange> get undoable {
    final held = _attentionIds;
    return [
      for (final change in _copy.pending)
        if (change['attempted'] != true && !held.contains(change['id']))
          _kept(change, null),
    ];
  }

  /// The later changes that removing [id], by Undo or Discard, holds for
  /// review, oldest first.
  List<KeptChange> heldByRemoval(String id) => _removal(_copy.pending, id).held;

  /// The roll as the changes before [changeId] leave it; null when there is
  /// none.
  FilmRoll? rollBefore(String changeId, String rollId) {
    final roll = _rollBefore(_copy.pending, changeId, rollId);
    return roll == null ? null : filmRollFromJson(roll);
  }

  Map<String, dynamic>? _rollBefore(
    List<Change> pending,
    String changeId,
    Object? rollId,
  ) =>
      _walk([...pending.takeWhile((change) => change['id'] != changeId)])
          .rolls[rollId] ??
      _serverRoll(rollId);

  /// [pending] without [id], each change that is then held marked so, and the
  /// later ones that depend on [id].
  ({List<Change> rest, List<KeptChange> held}) _removal(
    List<Change> pending,
    String id,
  ) {
    final at = pending.indexWhere((change) => change['id'] == id);
    if (at < 0) return (rest: pending, held: const []);
    final removed = pending[at];
    final rollIds = _rollsOf(removed).toSet();
    // The camera that an unload or discard of a loaded roll would have freed.
    final freed = _isAdd(removed)
        ? null
        : switch (_rollBefore(pending, id, removed['rollId'])?['loading']) {
            {'open': true, 'cameraId': final camera} => camera,
            _ => null,
          };
    final before = {for (final change in _walk(pending).attention) change.id};
    final later = {for (final change in pending.skip(at + 1)) change['id']};
    final rest = _without(pending, id);
    final attention = _walk(rest).attention;
    final problems = {
      for (final change in attention) change.id: change.problem,
    };
    return (
      rest: [
        for (final change in rest)
          if (change['problem'] == null && problems[change['id']] != null)
            {...change, 'problem': problems[change['id']]!.name}
          else
            change,
      ],
      held: [
        for (final change in attention)
          if (later.contains(change.id) &&
              (!before.contains(change.id) ||
                  change.rollIds.any(rollIds.contains) ||
                  change.problem == ActionProblem.cameraInUse &&
                      switch (change.input) {
                        LoadInput(:final cameraId) => cameraId == freed,
                        _ => false,
                      }))
            change,
      ],
    );
  }

  /// Goes through the changes, oldest first, each against the server's rolls
  /// with the earlier ones that still hold: those rolls, by ID, and the changes
  /// that are held.
  ({Map<String, Map<String, dynamic>> rolls, List<KeptChange> attention})
  _walk([List<Change>? pending]) {
    final rolls = <String, Map<String, dynamic>>{};
    final held = <String>{};
    // Rolls changed elsewhere, or by a change not known to be recorded.
    final moved = <String>{};
    final attention = <KeptChange>[];
    for (final change in pending ?? _copy.pending) {
      final body = change['body'] as Map<String, dynamic>;
      var problem = switch (change['problem']) {
        null => null,
        final name =>
          ActionProblem.values.asNameMap()[name] ?? ActionProblem.refused,
      };
      if (_isAdd(change)) {
        final ids = _rollsOf(change);
        if (problem != null) {
          held.addAll(ids);
          attention.add(_kept(change, problem));
          continue;
        }
        // A read after a lost answer may already hold some of them.
        final absent = ids.where((id) => _serverRoll(id) == null).toList();
        for (final id in absent) {
          rolls[id] = pendingRoll(
            id,
            body,
            change['stock'] as Map<String, dynamic>,
            change['createdAt'] as String,
          );
        }
        if (absent.length < ids.length && !_recorded(change)) {
          moved.addAll(ids);
        }
        continue;
      }
      final rollId = change['rollId'] as String;
      if (problem == null && held.contains(rollId)) {
        problem = ActionProblem.earlierPending;
      }
      final roll = rolls[rollId] ?? _serverRoll(rollId);
      // A change made for another version is settled when it is sent.
      // A later one may fit by number only, so none of the roll follows.
      final fits =
          !moved.contains(rollId) &&
          roll?['version'] == body['expectedVersion'];
      if (problem == null &&
          fits &&
          body['action'] == RollAction.load.name &&
          _view(rolls).any(
            (other) => other['id'] != rollId && _holds(other, body['cameraId']),
          )) {
        problem = ActionProblem.cameraInUse;
      }
      if (problem != null) {
        held.add(rollId);
        attention.add(_kept(change, problem));
      } else if (fits) {
        rolls[rollId] = rollAfter(roll!, body, _choices);
      } else if (change['attempted'] != true || !_recorded(change)) {
        moved.add(rollId);
      }
    }
    return (rolls: rolls, attention: attention);
  }

  bool _isAdd(Change change) => (change['body'] as Map)['ids'] != null;

  List<String> _rollsOf(Change change) => _isAdd(change)
      ? ((change['body'] as Map)['ids'] as List).cast<String>()
      : [change['rollId'] as String];

  KeptChange _kept(Change change, ActionProblem? problem) {
    final body = change['body'] as Map<String, dynamic>;
    final add = _isAdd(change);
    return (
      id: change['id'] as String,
      rollIds: _rollsOf(change),
      action: RollAction.values.asNameMap()[body['action']],
      input: add ? null : actionInputFromJson(body),
      added: add ? newRollsFromJson(body) : null,
      titles: {...?(change['titles'] as Map?)?.cast<String, String>()},
      problem: problem,
      fields: {...?(change['fields'] as List?)?.cast<String>()},
      neverAdded: change['neverAdded'] == true,
    );
  }

  /// The server's rolls, and those to be added, as [changed] by the pending
  /// changes.
  Iterable<Map<String, dynamic>> _view(
    Map<String, Map<String, dynamic>> changed,
  ) => {
    for (final roll in _copy.items(Collection.rolls)) roll['id']: roll,
    ...changed,
  }.values;

  Map<String, dynamic>? _serverRoll(Object? id) => _copy
      .items(Collection.rolls)
      .where((roll) => roll['id'] == id)
      .firstOrNull;

  /// Whether the roll is loaded in the camera.
  bool _holds(Map<String, dynamic> roll, Object? cameraId) =>
      switch (roll['loading']) {
        {'open': true, 'cameraId': final id} => id == cameraId,
        _ => false,
      };

  Set<String> get _attentionIds => {for (final change in attention) change.id};

  /// The changes that are still to be sent.
  Iterable<Change> get _toSend {
    final held = _attentionIds;
    return _copy.pending.where((change) => !held.contains(change['id']));
  }

  int get unsentCount => _toSend.length;
  Set<String> get unsentRollIds => {
    for (final change in _toSend) ..._rollsOf(change),
  };

  /// Whether a change of the roll is still to be sent.
  bool unsent(String rollId) => unsentRollIds.contains(rollId);

  /// [pending] without the change, and the later ones of its rolls held.
  List<Change> _without(List<Change> pending, String id) {
    final at = pending.indexWhere((change) => change['id'] == id);
    if (at < 0) return pending;
    final removed = pending[at];
    final rollIds = _rollsOf(removed).toSet();
    // The rolls of such an add never existed; of another add, they may have.
    final neverAdded =
        _isAdd(removed) &&
        !(removed['problem'] == null && removed['badAnswer'] == true) &&
        !{
          ActionProblem.changed.name,
          ActionProblem.unconfirmed.name,
          ActionProblem.alreadyAdded.name,
        }.contains(removed['problem']);
    return [
      ...pending.take(at),
      for (final later in pending.skip(at + 1))
        _rollsOf(later).any(rollIds.contains)
            ? {
                ...later,
                'problem':
                    later['problem'] ?? ActionProblem.earlierPending.name,
                if (neverAdded) 'neverAdded': true,
              }
            : later,
    ];
  }

  /// Removes a change that needs attention and, in the same write, holds those
  /// that depend on it. False when that cannot be written, and then all stay as
  /// they were.
  Future<bool> discard(String id) async {
    final done = await _copy.editPending(
      (pending) => _removal(pending, id).rest,
    );
    if (done) notifyListeners();
    return done;
  }

  /// Removes a change that was never attempted and, in the same write, holds
  /// every later one that depends on it.
  Future<UndoResult> undo(String id) async {
    final change = _copy.pending
        .where((change) => change['id'] == id)
        .firstOrNull;
    // Marked with no wait after the check, as the attempt in [_send] is: a
    // change is either removed or sent.
    if (change == null || change['attempted'] == true) {
      return UndoResult.attempted;
    }
    _undoing.add(id);
    try {
      final done = await _copy.editPending(
        (pending) => _removal(pending, id).rest,
      );
      if (done) notifyListeners();
      return done ? UndoResult.done : UndoResult.notSaved;
    } finally {
      _undoing.remove(id);
    }
  }

  /// The cameras that hold a film, by the rolls with the pending changes. Null
  /// when the rolls were never read.
  Set<String>? get occupiedCameras {
    if (!_copy.has(Collection.rolls)) return null;
    return {
      for (final roll in _view(changedRolls))
        if (roll['loading'] case {'open': true, 'cameraId': final String id})
          id,
    };
  }

  /// The rolls that the pending changes add or alter, by ID, as they are with
  /// them.
  Map<String, Map<String, dynamic>> get changedRolls => _walk().rolls;

  ActionChoices get _choices => (
    cameras: [..._copy.items(Collection.cameras)],
    lenses: [..._copy.items(Collection.lenses)],
    labs: [..._copy.items(Collection.labs)],
    scanners: [..._copy.items(Collection.scanners)],
  );

  /// The open form was left, so a refusal is no longer handed to it.
  void stopWaiting() => _waiting.clear();

  /// Saves the change, then tries to send it. Null when it is recorded, on the
  /// server or only on this phone. A failure means that it was not kept.
  Future<ActionFailure?> record(
    String rollId,
    int expectedVersion,
    ActionInput input,
  ) {
    final body = actionToJson(input, expectedVersion);
    return _record({
      'rollId': rollId,
      'body': body,
      'titles': chosenTitles(
        body,
        _choices,
        changedRolls[rollId] ?? _serverRoll(rollId),
      ),
    });
  }

  /// [record], for rolls to add: the server adds all of them or none.
  /// [stock] is the one chosen: a later read of the stocks may not list it.
  Future<ActionFailure?> recordAdd(NewRolls input, FilmStock stock) {
    return _record({
      'body': newRollsToJson(input),
      // Kept, so that the rolls show even when the stock is gone from the copy.
      'stock': {
        'brand': stock.brand,
        'name': stock.name,
        'manufacturer': stock.manufacturer,
        'status': stock.archived ? 'archived' : 'active',
      },
      'titles': {input.filmStockId: '${stock.brand} ${stock.name}'},
      'createdAt': _copy.now.toUtc().toIso8601String(),
    });
  }

  Future<ActionFailure?> _record(Change change) async {
    final id = newId();
    _waiting.add(id);
    try {
      final kept = await _copy.addPending({
        'id': id,
        ...change,
        'attempted': false,
      });
      if (!kept) {
        return (problem: ActionProblem.notSaved, fields: const <String>{});
      }
      notifyListeners();
      try {
        await sync();
      } catch (_) {
        // No connection: it is sent by a later sync.
      }
      // Handed to the form only while it is open: else it needs attention.
      final refusal = _waiting.contains(id) ? _refusals[id] : null;
      if (refusal != null) {
        await _copy.removePending(id);
        notifyListeners();
      }
      _stopped = attention
          .where((change) => change.id == id)
          .firstOrNull
          ?.problem;
      return refusal;
    } finally {
      _refusals.remove(id);
      _waiting.remove(id);
    }
  }

  /// Reads the rolls, then sends what is pending, oldest first. Returns the
  /// rolls as the server last answered. Throws when a read fails, a later one
  /// too: a caller that joined must not take an older answer for its own. One runs at a time for an account.
  Future<List<FilmRoll>> sync() {
    _asked++;
    final session = _copy.session;
    if (_running case final running? when _runningFor == session) {
      return running;
    }
    _runningFor = session;
    return _running = _run(session);
  }

  Future<List<FilmRoll>> _run(Object? session) async {
    try {
      List<FilmRoll> rolls;
      int asked;
      do {
        asked = _asked;
        rolls = await _copy.fetch(
          Collection.rolls,
          '/api/film-rolls',
          filmRollFromJson,
        );
        await _send(session, rolls);
      } while (asked != _asked && session == _copy.session);
      return rolls;
    } finally {
      // No wait between the last check and this, so no trigger is missed.
      if (_runningFor == session) _running = null;
    }
  }

  /// Whether the rolls, as last read, are what the change was made on: for an
  /// add, none of them exists.
  bool _fits(Change change) => _isAdd(change)
      ? _rollsOf(change).every((id) => _serverRoll(id) == null)
      : _serverRoll(change['rollId'])?['version'] ==
            (change['body'] as Map)['expectedVersion'];

  /// Whether the roll, as last read, shows that a change with a lost answer was
  /// recorded.
  bool _recorded(Change change) {
    final body = change['body'] as Map<String, dynamic>;
    if (_isAdd(change)) {
      final input = newRollsFromJson(body);
      return input.ids.every((id) {
        final roll = _serverRoll(id);
        return roll != null &&
            roll['version'] == 1 &&
            input.isRecordedOn(filmRollFromJson(roll));
      });
    }
    final roll = _serverRoll(change['rollId']);
    final input = actionInputFromJson(body);
    return input != null &&
        roll != null &&
        roll['version'] == (body['expectedVersion'] as int) + 1 &&
        input.isRecordedOn(filmRollFromJson(roll));
  }

  /// Removes a change that a read shows as recorded. False when that cannot be
  /// written.
  Future<bool> _confirm(Change change) async {
    final saved = await _copy.removePending(change['id'] as String);
    notifyListeners();
    return saved;
  }

  /// Keeps why [change] is not sent, and notes it for the form that is waiting
  /// for its first try. False when that cannot be written.
  Future<bool> _refuse(
    Change change,
    ActionFailure failure, {
    required bool first,
  }) async {
    final id = change['id'] as String;
    if (first && _waiting.contains(id)) _refusals[id] = failure;
    final saved = await _copy.updatePending({
      ...change,
      'problem': failure.problem.name,
      'fields': [...failure.fields],
    });
    notifyListeners();
    return saved;
  }

  ActionFailure _failed(ActionProblem problem) =>
      (problem: problem, fields: const <String>{});

  /// Saves why each load of a taken camera is held, reached by this send or not:
  /// a camera that is free later must not send it unasked. False when that
  /// cannot be written.
  Future<bool> _keepTaken() async {
    for (final held in attention) {
      if (held.problem != ActionProblem.cameraInUse) continue;
      final change = _copy.pending
          .where((change) => change['id'] == held.id)
          .firstOrNull;
      if (change == null || change['problem'] != null) continue;
      final first = change['attempted'] != true;
      if (!await _refuse(
        change,
        _failed(ActionProblem.cameraInUse),
        first: first,
      )) {
        return false;
      }
    }
    return true;
  }

  /// Puts [fields] on the change as it is now. False when that cannot be
  /// written.
  Future<bool> _mark(String id, Change fields) async {
    final now = _copy.pending.where((change) => change['id'] == id).firstOrNull;
    if (now == null) return true;
    final saved = await _copy.updatePending({...now, ...fields});
    notifyListeners();
    return saved;
  }

  /// Stops at the first change that gets no answer, or when the phone cannot be
  /// written.
  Future<void> _send(Object? session, List<FilmRoll> rolls) async {
    // Rolls with a change that is still unsent, which the later ones follow.
    final behind = <String>{};
    for (final change in [..._copy.pending]) {
      if (session != _copy.session) return;
      if (!await _keepTaken()) return;
      final id = change['id'] as String;
      // Handed to its open form, or discarded.
      if (!_copy.pending.any((now) => now['id'] == id)) continue;
      final rollIds = _rollsOf(change);
      if (_undoing.contains(id)) behind.addAll(rollIds);
      if (rollIds.any(behind.contains)) continue;
      final body = change['body'] as Map<String, dynamic>;
      final first = change['attempted'] != true;
      // Asked now: a change may have been discarded since the loop began.
      if (_attentionIds.contains(id)) continue;
      // The camera is not free before an earlier load or unload of it is
      // answered.
      if (body['action'] == RollAction.load.name &&
          (_copy
                  .items(Collection.rolls)
                  .any(
                    (roll) =>
                        behind.contains(roll['id']) &&
                        _holds(roll, body['cameraId']),
                  ) ||
              _copy.pending.any(
                (earlier) =>
                    behind.contains(earlier['rollId']) &&
                    (earlier['body'] as Map)['cameraId'] == body['cameraId'],
              ))) {
        behind.addAll(rollIds);
        continue;
      }
      // Never sent over a change made elsewhere. After a lost answer, it may
      // also be this change that moved the roll.
      if (!_fits(change)) {
        if (!first && _recorded(change)) {
          if (!await _confirm(change)) return;
          continue;
        }
        final problem = first
            ? ActionProblem.changed
            : ActionProblem.unconfirmed;
        if (!await _refuse(change, _failed(problem), first: first)) return;
        continue;
      }
      final attempted = {...change, 'attempted': true};
      if (!await _copy.updatePending(attempted)) {
        // Not recorded as tried, so not tried.
        if (first) await _copy.updatePending(change);
        return;
      }
      // Undo is no longer offered for it.
      notifyListeners();
      // Checked with no wait before the request, which takes the cookies.
      if (session != _copy.session) return;
      final add = _isAdd(change);
      // A 401 or a distrusted origin wrote nothing: the change was not tried,
      // unless an earlier request of it went unanswered.
      Future<void> untried() async {
        if (first) await _mark(id, {'attempted': false});
      }

      final http.Response response;
      try {
        // shortcut: when another request ends the session while this one is in
        // flight, the copy is closed and the change stays tried; write to the
        // closed copy if that is ever seen.
        response = await _api.post(
          add ? '/api/film-rolls' : '/api/film-rolls/${rollIds.single}/actions',
          body,
          rejected: untried,
        );
      } catch (_) {
        return;
      }
      if (session != _copy.session) return;
      // The session stays when no screen is signed in yet.
      if (response.statusCode == 401) return;
      // No answer of the server's: offline.
      if (gatewayErrors.contains(response.statusCode)) return;
      // An answer that does not say whether the change was recorded holds only
      // its rolls. It is sent again until it is discarded.
      Future<bool> keepUnknown() {
        behind.addAll(rollIds);
        return _mark(id, {'badAnswer': true});
      }

      // An add is answered 201, with its rolls.
      if (response.statusCode == 200 || response.statusCode == 201) {
        final List<Map<String, dynamic>> answered;
        try {
          final json = jsonDecode(utf8.decode(response.bodyBytes));
          answered = [
            for (final roll in add ? json as List : [json])
              roll as Map<String, dynamic>,
          ];
          answered.forEach(filmRollFromJson);
          if (!setEquals({
            for (final roll in answered) roll['id'],
          }, rollIds.toSet())) {
            throw const FormatException('other rolls');
          }
        } catch (_) {
          // Not the API's answer, such as a sign-in page of a network.
          if (!await keepUnknown()) return;
          continue;
        }
        final saved = await _copy.removePending(id, answered);
        notifyListeners();
        if (!saved) return;
        continue;
      }
      ActionFailure? refusal;
      try {
        // Kept unsent, as after no answer.
        if (originDenied(response)) return await untried();
        refusal = failureFromResponse(response);
      } catch (_) {
        // A server error, or not the API's answer.
      }
      // Without a code, the answer does not say that nothing was written.
      if (refusal == null || refusal.problem == ActionProblem.unconfirmed) {
        if (!await keepUnknown()) return;
        continue;
      }
      var failure = refusal;
      // A refused retry says nothing about the first request, which may have
      // been recorded since the rolls were read.
      if (!first) {
        try {
          await _copy.fetch(
            Collection.rolls,
            '/api/film-rolls',
            filmRollFromJson,
          );
        } catch (_) {
          return;
        }
        if (session != _copy.session) return;
        if (_recorded(change)) {
          if (!await _confirm(change)) return;
          continue;
        }
        if (!_fits(change)) failure = _failed(ActionProblem.unconfirmed);
      }
      if (!await _refuse(attempted, failure, first: first)) {
        // Kept as tried and not refused, it is sent again after a restart, so
        // the write is tried once more.
        // shortcut: if this fails too and the app is closed before any later
        // write, the change is sent once more.
        await _copy.save();
        return;
      }
      // The roll is read again, as it is not what the change was made on.
      _asked++;
    }
  }
}
