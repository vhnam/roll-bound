import 'package:rollbound/domain/models/film_roll.dart';

/// The actions the app records.
enum RollAction { load, unload }

/// The contract's `FILM_ROLL_ACTIONS_BY_STATUS`, for the actions the app has.
List<RollAction> actionsFor(String status) => switch (status) {
  'inStock' => const [RollAction.load],
  'loaded' => const [RollAction.unload],
  _ => const [],
};

/// What a photographer enters for one action. Dates are "yyyy-mm-dd".
sealed class ActionInput {
  const ActionInput();

  RollAction get action;

  /// Whether a roll read again shows that this input was recorded.
  bool isRecordedOn(FilmRoll roll);
}

class LoadInput extends ActionInput {
  const LoadInput({
    required this.sessionId,
    required this.cameraId,
    required this.loadedDate,
    required this.shootingIso,
  });

  /// The loading record's ID, the same on every retry.
  final String sessionId, cameraId;
  final String? loadedDate;
  final int? shootingIso;

  @override
  RollAction get action => RollAction.load;

  @override
  bool isRecordedOn(FilmRoll roll) => roll.loading?.id == sessionId;
}

class UnloadInput extends ActionInput {
  const UnloadInput({
    required this.unloadedDate,
    required this.exposedFrames,
    required this.shootingNotes,
  });

  final String? unloadedDate, shootingNotes;
  final int? exposedFrames;

  @override
  RollAction get action => RollAction.unload;

  @override
  bool isRecordedOn(FilmRoll roll) =>
      roll.status == 'exposed' &&
      roll.loading?.unloadedDate == unloadedDate &&
      roll.loading?.exposedFrames == exposedFrames &&
      roll.loading?.shootingNotes == shootingNotes;
}

/// Why an action is not known to be recorded.
enum ActionProblem {
  /// The roll was changed elsewhere, and has been read again.
  changed,

  /// Not known to be recorded or not. It is checked before anything is sent
  /// again.
  unconfirmed,

  /// Checked: the roll is as it was, so sending again is safe.
  unchanged,
  cameraInUse,
  notAllowed,
  invalid,
  forbidden,

  /// Refused for a reason that the app has no words for.
  refused,
}

/// [fields] are the request fields that the server refused.
typedef ActionFailure = ({ActionProblem problem, Set<String> fields});
