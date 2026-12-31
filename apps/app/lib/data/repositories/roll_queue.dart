import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;

import 'package:rollbound/data/models/camera_json.dart';
import 'package:rollbound/data/models/film_roll_json.dart';
import 'package:rollbound/data/models/lens_json.dart';
import 'package:rollbound/data/models/roll_action_json.dart';
import 'package:rollbound/data/repositories/saved_copy.dart';
import 'package:rollbound/data/services/api_client.dart';
import 'package:rollbound/domain/models/film_roll.dart';
import 'package:rollbound/domain/models/new_id.dart';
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
  List<AttentionChange> get attention => _walk().attention;

  /// Goes through the changes, oldest first, each against the server's rolls
  /// with the earlier ones that still hold: those rolls, by ID, and the changes
  /// that are held.
  ({Map<String, Map<String, dynamic>> rolls, List<AttentionChange> attention})
  _walk() {
    final rolls = <String, Map<String, dynamic>>{};
    final held = <String>{};
    // Rolls changed elsewhere, or by a change not known to be recorded.
    final moved = <String>{};
    final attention = <AttentionChange>[];
    for (final change in _copy.pending) {
      final rollId = change['rollId'] as String;
      final body = change['body'] as Map<String, dynamic>;
      var problem = switch (change['problem']) {
        null => null,
        final name =>
          ActionProblem.values.asNameMap()[name] ?? ActionProblem.refused,
      };
      if (problem == null && held.contains(rollId)) {
        problem = ActionProblem.earlierPending;
      }
      final roll = rolls[rollId] ?? _item(Collection.rolls, rollId);
      // A change made for another version is settled when it is sent.
      // A later one may fit by number only, so none of the roll follows.
      final fits =
          !moved.contains(rollId) &&
          roll?['version'] == body['expectedVersion'];
      if (problem == null &&
          fits &&
          body['action'] == RollAction.load.name &&
          _copy
              .items(Collection.rolls)
              .any(
                (other) =>
                    other['id'] != rollId &&
                    _holds(rolls[other['id']] ?? other, body['cameraId']),
              )) {
        problem = ActionProblem.cameraInUse;
      }
      if (problem != null) {
        held.add(rollId);
        attention.add((
          id: change['id'] as String,
          rollId: rollId,
          action: RollAction.values.asNameMap()[body['action']],
          input: actionInputFromJson(body),
          titles: {...?(change['titles'] as Map?)?.cast<String, String>()},
          problem: problem,
          fields: {...?(change['fields'] as List?)?.cast<String>()},
        ));
      } else if (fits) {
        rolls[rollId] = _applied(roll!, body);
      } else if (change['attempted'] != true || !_recorded(change)) {
        moved.add(rollId);
      }
    }
    return (rolls: rolls, attention: attention);
  }

  Map<String, dynamic>? _item(Collection name, Object? id) =>
      _copy.items(name).where((item) => item['id'] == id).firstOrNull;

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
    for (final change in _toSend) change['rollId'] as String,
  };

  /// Whether a change of the roll is still to be sent.
  bool unsent(String rollId) => unsentRollIds.contains(rollId);

  /// Removes a change that needs attention and, in the same write, holds the
  /// later ones of its roll. False when that cannot be written, and then all
  /// stay as they were.
  Future<bool> discard(String id) async {
    final done = await _copy.editPending((pending) {
      final at = pending.indexWhere((change) => change['id'] == id);
      if (at < 0) return pending;
      final rollId = pending[at]['rollId'];
      return [
        ...pending.take(at),
        for (final later in pending.skip(at + 1))
          later['rollId'] == rollId && later['problem'] == null
              ? {...later, 'problem': ActionProblem.earlierPending.name}
              : later,
      ];
    });
    if (done) notifyListeners();
    return done;
  }

  /// The IDs of the changes of the roll that a write outside the queue must not
  /// overtake.
  Set<String> unsentBefore(String rollId) => {
    for (final change in _toSend)
      if (change['rollId'] == rollId) change['id'] as String,
  };

  /// Whether any of these changes is still not confirmed.
  bool holds(Set<String> ids) =>
      _copy.pending.any((change) => ids.contains(change['id']));

  /// The cameras that hold a film, by the rolls with the pending changes. Null
  /// when the rolls were never read.
  Set<String>? get occupiedCameras {
    if (!_copy.has(Collection.rolls)) return null;
    final changed = changedRolls;
    return {
      for (final roll in _copy.items(Collection.rolls))
        if ((changed[roll['id']] ?? roll)['loading'] case {
          'open': true,
          'cameraId': final String id,
        })
          id,
    };
  }

  /// The rolls that the pending changes alter, by ID, as they are with them.
  Map<String, Map<String, dynamic>> get changedRolls => _walk().rolls;

  /// The server's [roll] after the change of [body].
  Map<String, dynamic> _applied(
    Map<String, dynamic> roll,
    Map<String, dynamic> body,
  ) {
    final version = (roll['version'] as int) + 1;
    if (body['action'] == RollAction.load.name) {
      // Deleted elsewhere since, the server refuses it when it is sent.
      final camera = switch (_item(Collection.cameras, body['cameraId'])) {
        final json? => cameraFromJson(json),
        null => null,
      };
      return {
        ...roll,
        'status': 'loaded',
        'version': version,
        'shootingIso': body['shootingIso'],
        'loading': {
          'id': body['sessionId'],
          'cameraId': body['cameraId'],
          'cameraTitle': camera?.title ?? '',
          'cameraFormat': camera?.format ?? '',
          'cameraMountName': camera?.mountName,
          'lenses': [
            for (final id in (body['lensIds'] ?? const []) as List)
              switch (_item(Collection.lenses, id)) {
                final json? => {
                  'id': id,
                  'title': lensFromJson(json).title,
                  'mountName': json['mountName'],
                },
                null => {'id': id, 'title': '', 'mountName': null},
              },
          ],
          'loadedDate': body['loadedDate'],
          'unloadedDate': null,
          'exposedFrames': null,
          'shootingNotes': null,
          'open': true,
        },
      };
    }
    if (body['action'] == RollAction.unload.name && roll['loading'] is Map) {
      return {
        ...roll,
        'status': 'exposed',
        'version': version,
        'loading': {
          ...roll['loading'] as Map<String, dynamic>,
          'unloadedDate': body['unloadedDate'],
          'exposedFrames': body['exposedFrames'],
          'shootingNotes': body['shootingNotes'],
          'open': false,
        },
      };
    }
    return roll;
  }

  /// The names of the gear chosen in [body], by ID, as the gear may be deleted
  /// while the change is kept.
  Map<String, String> _titles(Map<String, Object?> body) => {
    if (_item(Collection.cameras, body['cameraId']) case final json?)
      json['id'] as String: cameraFromJson(json).title,
    for (final id in (body['lensIds'] ?? const []) as List)
      if (_item(Collection.lenses, id) case final json?)
        id as String: lensFromJson(json).title,
  };

  /// Saves the change, then tries to send it. Null when it is recorded, on the
  /// server or only on this phone. A failure means that it was not kept.
  Future<ActionFailure?> record(
    String rollId,
    int expectedVersion,
    ActionInput input,
  ) async {
    final id = newId();
    _waiting.add(id);
    try {
      final body = actionToJson(input, expectedVersion);
      final kept = await _copy.addPending({
        'id': id,
        'rollId': rollId,
        'body': body,
        'titles': _titles(body),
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
      _stopped = attention
          .where((change) => change.id == id)
          .firstOrNull
          ?.problem;
      return _refusals.remove(id);
    } finally {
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

  /// Whether the roll, as last read, is what the change was made on.
  bool _fits(Change change) =>
      _item(Collection.rolls, change['rollId'])?['version'] ==
      (change['body'] as Map)['expectedVersion'];

  /// Whether the roll, as last read, shows that a change with a lost answer was
  /// recorded. Only an ID chosen here can show it: a load's.
  bool _recorded(Change change) {
    final body = change['body'] as Map<String, dynamic>;
    final roll = _item(Collection.rolls, change['rollId']);
    final input = actionInputFromJson(body);
    return input is LoadInput &&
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

  /// Keeps why [change] is not sent, or hands it to the form that is waiting
  /// for its first try. False when that cannot be written.
  Future<bool> _refuse(
    Change change,
    ActionFailure failure, {
    required bool first,
  }) async {
    final id = change['id'] as String;
    final bool saved;
    if (first && _waiting.contains(id)) {
      _refusals[id] = failure;
      saved = await _copy.removePending(id);
    } else {
      saved = await _copy.updatePending({
        ...change,
        'problem': failure.problem.name,
        'fields': [...failure.fields],
      });
    }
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
      if (!await _refuse(change, _failed(held.problem), first: first)) {
        return false;
      }
    }
    return true;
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
      final rollId = change['rollId'] as String;
      if (behind.contains(rollId)) continue;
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
        behind.add(rollId);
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
      // Checked with no wait before the request, which takes the cookies.
      if (session != _copy.session) return;
      final http.Response response;
      try {
        response = await _api.post('/api/film-rolls/$rollId/actions', body);
      } catch (_) {
        return;
      }
      if (session != _copy.session) return;
      if (response.statusCode == 200) {
        final Map<String, dynamic> roll;
        try {
          roll = jsonDecode(
            utf8.decode(response.bodyBytes),
          ) as Map<String, dynamic>;
          filmRollFromJson(roll);
          if (roll['id'] != rollId) return;
        } catch (_) {
          // Not the API's answer, such as a sign-in page of a network.
          return;
        }
        final saved = await _copy.removePending(id, roll);
        notifyListeners();
        if (!saved) return;
        continue;
      }
      ActionFailure failure;
      try {
        // Kept unsent, as after no answer.
        if (originDenied(response)) return;
        failure = failureFromResponse(response);
      } catch (_) {
        return;
      }
      // Without a code, the answer does not say that nothing was written.
      if (failure.problem == ActionProblem.unconfirmed) {
        behind.add(rollId);
        continue;
      }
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
