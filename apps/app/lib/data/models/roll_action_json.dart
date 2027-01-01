import 'dart:convert';

import 'package:http/http.dart' as http;

import 'package:rollbound/data/models/film_roll_json.dart';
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
