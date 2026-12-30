import 'package:rollbound/domain/models/roll_action.dart';

// `filmRollActionSchema`, in packages/contracts.

Map<String, Object?> actionToJson(ActionInput input, int expectedVersion) => {
  'action': input.action.name,
  'expectedVersion': expectedVersion,
  ...switch (input) {
    LoadInput() => {
      'sessionId': input.sessionId,
      'cameraId': input.cameraId,
      'loadedDate': input.loadedDate,
      'shootingIso': input.shootingIso,
    },
    UnloadInput() => {
      'unloadedDate': input.unloadedDate,
      'exposedFrames': input.exposedFrames,
      'shootingNotes': input.shootingNotes,
    },
  },
};
