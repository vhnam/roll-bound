import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;

import 'package:rollbound/data/models/film_roll_json.dart';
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
  /// problem, and the later ones of their rolls.
  List<AttentionChange> get attention {
    final held = <String>{};
    final changes = <AttentionChange>[];
    for (final change in _copy.pending) {
      final rollId = change['rollId'] as String;
      final problem = change['problem'];
      if (problem == null && !held.contains(rollId)) continue;
      held.add(rollId);
      final body = change['body'] as Map<String, dynamic>;
      changes.add((
        id: change['id'] as String,
        rollId: rollId,
        action: RollAction.values.asNameMap()[body['action']],
        input: actionInputFromJson(body),
        problem: problem == null
            ? ActionProblem.earlierPending
            : ActionProblem.values.asNameMap()[problem] ??
                  ActionProblem.refused,
        fields: {...?(change['fields'] as List?)?.cast<String>()},
      ));
    }
    return changes;
  }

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

  /// The IDs of the changes that a write outside the queue must not overtake:
  /// the unsent ones of the roll, and of the roll that [cameraId] holds.
  Set<String> unsentBefore(String rollId, String? cameraId) {
    final rollIds = {
      rollId,
      for (final roll in _copy.items(Collection.rolls))
        if (roll['loading'] case {'open': true, 'cameraId': final String id}
            when id == cameraId)
          roll['id'],
    };
    return {
      for (final change in _toSend)
        if (rollIds.contains(change['rollId'])) change['id'] as String,
    };
  }

  /// Whether any of these changes is still not confirmed.
  bool holds(Set<String> ids) =>
      _copy.pending.any((change) => ids.contains(change['id']));

  /// The cameras that hold a film, by the rolls with the pending changes. Null
  /// when the rolls were never read.
  Set<String>? get occupiedCameras => !_copy.has(Collection.rolls)
      ? null
      : {
          for (final roll in _copy.items(Collection.rolls))
            if (applied(roll)['loading'] case {
              'open': true,
              'cameraId': final String id,
            })
              id,
        };

  /// The server's [roll] with the pending changes that still fit it.
  Map<String, dynamic> applied(Map<String, dynamic> roll) {
    var shown = roll;
    for (final change in _toSend) {
      final body = change['body'] as Map<String, dynamic>;
      if (change['rollId'] != shown['id'] ||
          body['expectedVersion'] != shown['version']) {
        continue;
      }
      if (body['action'] == RollAction.unload.name && shown['loading'] is Map) {
        shown = {
          ...shown,
          'status': 'exposed',
          'version': (shown['version'] as int) + 1,
          'loading': {
            ...shown['loading'] as Map<String, dynamic>,
            'unloadedDate': body['unloadedDate'],
            'exposedFrames': body['exposedFrames'],
            'shootingNotes': body['shootingNotes'],
            'open': false,
          },
        };
      }
    }
    return shown;
  }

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
      final kept = await _copy.addPending({
        'id': id,
        'rollId': rollId,
        'body': actionToJson(input, expectedVersion),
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
  bool _fits(Change change) => _copy
      .items(Collection.rolls)
      .any(
        (roll) =>
            roll['id'] == change['rollId'] &&
            roll['version'] == (change['body'] as Map)['expectedVersion'],
      );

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

  /// Stops at the first change that gets no answer, or when the phone cannot be
  /// written.
  Future<void> _send(Object? session, List<FilmRoll> rolls) async {
    // Rolls with a change that is still unsent, which the later ones follow.
    final behind = <String>{};
    for (final change in [..._copy.pending]) {
      if (session != _copy.session) return;
      final id = change['id'] as String;
      final rollId = change['rollId'] as String;
      // Asked now: a change may have been discarded since the loop began.
      if (behind.contains(rollId) || !_toSend.any((now) => now['id'] == id)) {
        continue;
      }
      final body = change['body'] as Map<String, dynamic>;
      final first = change['attempted'] != true;
      // Never sent over a change made elsewhere. After a lost answer, it may
      // also be this change that moved the roll.
      if (!_fits(change)) {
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
