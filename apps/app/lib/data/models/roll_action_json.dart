import 'dart:convert';

import 'package:http/http.dart' as http;

import 'package:rollbound/data/models/camera_json.dart';
import 'package:rollbound/data/models/film_roll_json.dart';
import 'package:rollbound/data/models/lens_json.dart';
import 'package:rollbound/domain/models/roll_action.dart';

// `filmRollActionSchema`, in packages/contracts.

Map<String, Object?> actionToJson(ActionInput input, int expectedVersion) => {
  'action': input.action.name,
  'expectedVersion': expectedVersion,
  ...switch (input) {
    LoadInput() => {
      'sessionId': input.sessionId,
      'cameraId': input.cameraId,
      if (input.lensIds.isNotEmpty) 'lensIds': input.lensIds.toList(),
      'loadedDate': input.loadedDate,
      'shootingIso': input.shootingIso,
    },
    UnloadInput() => {
      'unloadedDate': input.unloadedDate,
      'exposedFrames': input.exposedFrames,
      'shootingNotes': input.shootingNotes,
    },
    DiscardInput() => {
      'reason': input.reason,
      'unloadedDate': ?input.unloadedDate,
    },
    ReturnToStockInput() => const <String, Object?>{},
    ScanInput() => {
      'scan': {
        'id': input.scanId,
        'method': input.method,
        'labId': input.labId,
        'selfScanned': input.selfScanned,
        'scannerId': input.scannerId,
        'scanDate': input.scanDate,
        'cost': switch (input.cost) {
          final cost? => {'amount': cost.amount, 'currency': cost.currency},
          null => null,
        },
        'notes': input.notes,
      },
    },
    DevelopmentInput() => {
      'developmentLabId': input.developmentLabId,
      'selfDeveloped': input.selfDeveloped,
      'submissionDate': input.submissionDate,
      'process': input.process,
      'pushPull': input.pushPull,
      'negativeCode': input.negativeCode,
      'processingNotes': input.processingNotes,
      'developedDate': input.developedDate,
      'processingCost': switch (input.processingCost) {
        final cost? => {'amount': cost.amount, 'currency': cost.currency},
        null => null,
      },
    },
  },
};

/// The entries of a kept change; null for an action that the app does not know.
ActionInput? actionInputFromJson(Map<String, dynamic> body) {
  final action = RollAction.values.asNameMap()[body['action']];
  return switch (action) {
    null => null,
    RollAction.load => LoadInput(
      sessionId: body['sessionId'] as String,
      cameraId: body['cameraId'] as String,
      loadedDate: body['loadedDate'] as String?,
      shootingIso: body['shootingIso'] as int?,
      lensIds: {...?(body['lensIds'] as List?)?.cast<String>()},
    ),
    RollAction.unload => UnloadInput(
      unloadedDate: body['unloadedDate'] as String?,
      exposedFrames: body['exposedFrames'] as int?,
      shootingNotes: body['shootingNotes'] as String?,
    ),
    RollAction.discard => DiscardInput.kept(
      reason: body['reason'] as String,
      unloadedDate: body['unloadedDate'] as String?,
    ),
    RollAction.returnToStock => const ReturnToStockInput(),
    RollAction.sendToLab || RollAction.markDeveloped => DevelopmentInput(
      action: action,
      developmentLabId: body['developmentLabId'] as String?,
      selfDeveloped: body['selfDeveloped'] as bool,
      submissionDate: body['submissionDate'] as String?,
      process: body['process'] as String?,
      pushPull: body['pushPull'] as int,
      negativeCode: body['negativeCode'] as String?,
      processingNotes: body['processingNotes'] as String?,
      developedDate: body['developedDate'] as String?,
      processingCost: moneyFromJson(body['processingCost']),
    ),
    RollAction.addScan => _scanInput(body['scan'] as Map<String, dynamic>),
  };
}

ScanInput _scanInput(Map<String, dynamic> scan) => ScanInput(
  scanId: scan['id'] as String,
  method: scan['method'] as String,
  labId: scan['labId'] as String?,
  selfScanned: scan['selfScanned'] as bool,
  scannerId: scan['scannerId'] as String?,
  scanDate: scan['scanDate'] as String?,
  cost: moneyFromJson(scan['cost']),
  notes: scan['notes'] as String?,
);

/// The lists that an action chooses from, as the server sent them.
typedef ActionChoices = ({
  List<Map<String, dynamic>> cameras,
  List<Map<String, dynamic>> lenses,
  List<Map<String, dynamic>> labs,
  List<Map<String, dynamic>> scanners,
});

Map<String, dynamic>? _chosen(List<Map<String, dynamic>> list, Object? id) =>
    list.where((item) => item['id'] == id).firstOrNull;

// A lab the roll already names may be in no list.
Object? _developmentLabName(
  Object? id,
  Map<String, dynamic>? roll,
  ActionChoices choices,
) =>
    _chosen(choices.labs, id)?['name'] ??
    (roll != null && id == roll['developmentLabId']
        ? roll['developmentLabName']
        : null);

/// The names of what [body] chose for [roll], by ID.
Map<String, String> chosenTitles(
  Map<String, Object?> body,
  ActionChoices choices,
  Map<String, dynamic>? roll,
) {
  final scan = body['scan'] as Map?;
  return {
    if (_chosen(choices.cameras, body['cameraId']) case final json?)
      json['id'] as String: cameraFromJson(json).title,
    for (final id in (body['lensIds'] ?? const []) as List)
      if (_chosen(choices.lenses, id) case final json?)
        id as String: lensFromJson(json).title,
    if (body['developmentLabId'] case final String id)
      id: ?(_developmentLabName(id, roll, choices) as String?),
    if (_chosen(choices.labs, scan?['labId']) case final json?)
      json['id'] as String: json['name'] as String,
    if (_chosen(choices.scanners, scan?['scannerId']) case final json?)
      json['id'] as String: json['name'] as String,
  };
}

/// The server's [roll] after the change of [body], as far as the app shows it.
Map<String, dynamic> rollAfter(
  Map<String, dynamic> roll,
  Map<String, dynamic> body,
  ActionChoices choices,
) {
  final input = actionInputFromJson(body);
  if (input == null) return roll;
  final next = {...roll, 'version': (roll['version'] as int) + 1};
  final loading = roll['loading'] as Map<String, dynamic>?;
  return switch (input) {
    LoadInput() => {
      ...next,
      'status': 'loaded',
      'shootingIso': input.shootingIso,
      'loading': _loadingAfter(input, choices),
    },
    UnloadInput() => {
      ...next,
      'status': 'exposed',
      if (loading != null)
        'loading': {
          ...loading,
          'unloadedDate': input.unloadedDate,
          'exposedFrames': input.exposedFrames,
          'shootingNotes': input.shootingNotes,
          'open': false,
        },
    },
    DiscardInput() => {
      ...next,
      'status': 'discarded',
      'notes': [roll['notes'] as String?, input.reason].nonNulls.join('\n\n'),
      if (roll['status'] == 'loaded' && loading != null)
        'loading': {
          ...loading,
          'unloadedDate': input.unloadedDate,
          'open': false,
        },
    },
    ReturnToStockInput() => {...next, 'status': 'inStock'},
    DevelopmentInput() => {
      ...next,
      for (final MapEntry(:key, :value) in body.entries)
        if (key != 'action' && key != 'expectedVersion') key: value,
      'status': input.action == RollAction.sendToLab
          ? 'sentToLab'
          : 'developed',
      'developmentLabName': _developmentLabName(
        input.developmentLabId,
        roll,
        choices,
      ),
    },
    ScanInput() => {
      ...next,
      'scans': [
        ...roll['scans'] as List,
        {
          ...body['scan'] as Map<String, dynamic>,
          'labName': _chosen(choices.labs, input.labId)?['name'],
          'labStatus': _chosen(choices.labs, input.labId)?['status'],
          'scannerName': _chosen(choices.scanners, input.scannerId)?['name'],
          'scannerStatus': _chosen(
            choices.scanners,
            input.scannerId,
          )?['status'],
        },
      ],
    },
  };
}

/// A camera or lens deleted elsewhere since has no name here; the server
/// refuses the load when it is sent.
Map<String, Object?> _loadingAfter(LoadInput input, ActionChoices choices) {
  final camera = switch (_chosen(choices.cameras, input.cameraId)) {
    final json? => cameraFromJson(json),
    null => null,
  };
  return {
    'id': input.sessionId,
    'cameraId': input.cameraId,
    'cameraTitle': camera?.title ?? '',
    'cameraFormat': camera?.format ?? '',
    'cameraMountName': camera?.mountName,
    'lenses': [
      for (final id in input.lensIds)
        switch (_chosen(choices.lenses, id)) {
          final json? => {
            'id': id,
            'title': lensFromJson(json).title,
            'mountName': json['mountName'],
          },
          null => {'id': id, 'title': '', 'mountName': null},
        },
    ],
    'loadedDate': input.loadedDate,
    'unloadedDate': null,
    'exposedFrames': null,
    'shootingNotes': null,
    'open': true,
  };
}

/// Whether the server turned a write away unread, as it does not trust the
/// app's address: a fault in its setup, not in the change. Throws when a 403 is
/// not the API's answer.
bool originDenied(http.Response response) =>
    response.statusCode == 403 &&
    (jsonDecode(utf8.decode(response.bodyBytes)) as Map)['code'] ==
        'ORIGIN_DENIED';

/// Why the server refused a write. Throws when the answer is not a refusal, so
/// that it may or may not be recorded.
ActionFailure failureFromResponse(http.Response response) {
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
      // An add whose roll IDs exist, and also a load whose loading ID belongs
      // to an earlier load: the app words both as for an add.
      'ID_IN_USE' => ActionProblem.alreadyAdded,
      // As on the web: a roll that is gone is settled by reading it again, and
      // an answer without a code does not say that nothing was written.
      'NOT_FOUND' || null => ActionProblem.unconfirmed,
      _ => ActionProblem.refused,
    },
    fields: {...?(body['fields'] as Map?)?.keys.cast<String>()},
  );
}
