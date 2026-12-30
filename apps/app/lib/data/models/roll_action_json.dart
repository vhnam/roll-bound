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
