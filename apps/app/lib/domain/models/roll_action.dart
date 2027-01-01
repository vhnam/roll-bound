import 'package:rollbound/domain/models/film_roll.dart';
import 'package:rollbound/domain/models/new_rolls.dart';

/// The actions the app records.
enum RollAction {
  load,
  unload,
  sendToLab,
  markDeveloped,
  addScan,
  discard,
  returnToStock,
}

/// The contract's `FILM_ROLL_ACTIONS_BY_STATUS`, for the actions the app has.
List<RollAction> actionsFor(String status) => switch (status) {
  'inStock' => const [RollAction.load, RollAction.discard],
  'loaded' => const [RollAction.unload, RollAction.discard],
  'exposed' => const [
    RollAction.sendToLab,
    RollAction.markDeveloped,
    RollAction.discard,
  ],
  'sentToLab' => const [
    RollAction.markDeveloped,
    RollAction.addScan,
    RollAction.discard,
  ],
  'developed' => const [RollAction.addScan, RollAction.discard],
  'discarded' => const [RollAction.returnToStock],
  _ => const [],
};

/// What a photographer enters for one action. Dates are "yyyy-mm-dd".
sealed class ActionInput {
  const ActionInput();

  RollAction get action;

  /// Whether a roll read again shows that this input was recorded. Only an ID
  /// chosen on the phone can show it: matching fields alone cannot.
  bool isRecordedOn(FilmRoll roll) => false;
}

class LoadInput extends ActionInput {
  const LoadInput({
    required this.sessionId,
    required this.cameraId,
    required this.loadedDate,
    required this.shootingIso,
    this.lensIds = const {},
  });

  /// The loading record's ID, the same on every retry.
  final String sessionId, cameraId;
  final String? loadedDate;
  final int? shootingIso;
  final Set<String> lensIds;

  @override
  RollAction get action => RollAction.load;

  @override
  bool isRecordedOn(FilmRoll roll) {
    final loading = roll.loading;
    return roll.status == 'loaded' &&
        roll.shootingIso == shootingIso &&
        loading?.id == sessionId &&
        loading!.cameraId == cameraId &&
        loading.loadedDate == loadedDate &&
        lensIds.length == loading.lenses.length &&
        loading.lenses.every((lens) => lensIds.contains(lens.id));
  }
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
}

class DiscardInput extends ActionInput {
  /// [today] is "yyyy-mm-dd".
  DiscardInput({
    required this.reason,
    required FilmRoll roll,
    required String today,
  }) : unloadedDate = roll.status == 'loaded' ? today : null;

  /// As kept on the phone.
  const DiscardInput.kept({required this.reason, required this.unloadedDate});

  final String reason;

  /// Only for a loaded roll: the photographer's day, which the server cannot
  /// know.
  final String? unloadedDate;

  @override
  RollAction get action => RollAction.discard;
}

class ReturnToStockInput extends ActionInput {
  const ReturnToStockInput();

  @override
  RollAction get action => RollAction.returnToStock;
}

/// Send to lab and Mark developed, which send the same fields: every one of the
/// roll's processing fields, so those not shown keep the roll's value.
class DevelopmentInput extends ActionInput {
  const DevelopmentInput({
    required this.action,
    required this.developmentLabId,
    required this.selfDeveloped,
    required this.submissionDate,
    required this.process,
    required this.pushPull,
    required this.negativeCode,
    required this.processingNotes,
    required this.developedDate,
    required this.processingCost,
  });

  @override
  final RollAction action;
  final String? developmentLabId, submissionDate, process;
  final String? negativeCode, processingNotes, developedDate;
  final bool selfDeveloped;
  final int pushPull;
  final Money? processingCost;
}

/// One time the negatives were digitized. It never changes the status.
class ScanInput extends ActionInput {
  const ScanInput({
    required this.scanId,
    required this.method,
    required this.labId,
    required this.selfScanned,
    required this.scannerId,
    required this.scanDate,
    required this.cost,
    required this.notes,
  });

  /// The scan's ID, the same on every retry.
  final String scanId, method;
  final String? labId, scannerId, scanDate, notes;
  final bool selfScanned;
  final Money? cost;

  @override
  RollAction get action => RollAction.addScan;

  @override
  bool isRecordedOn(FilmRoll roll) => roll.scans.any(
    (scan) =>
        scan.id == scanId &&
        scan.method == method &&
        scan.labId == labId &&
        scan.selfScanned == selfScanned &&
        scan.scannerId == scannerId &&
        scan.scanDate == scanDate &&
        scan.cost == cost &&
        scan.notes == notes,
  );
}

/// Why an action is not known to be recorded.
enum ActionProblem {
  /// The roll was changed elsewhere, and has been read again.
  changed,

  /// Not known to be recorded or not. It is checked before anything is sent
  /// again.
  unconfirmed,

  /// The server's last answer does not say whether it was recorded. It is sent
  /// again until discarded.
  badAnswer,

  cameraInUse,
  notAllowed,
  invalid,
  forbidden,

  /// Some of the rolls of an add exist with other entries: sending again
  /// could add duplicates.
  alreadyAdded,

  /// Refused for a reason that the app has no words for.
  refused,

  /// The change could not be saved on the phone, so it was not sent.
  notSaved,

  /// An earlier change on this phone is not recorded, so this was not sent.
  earlierPending,
}

/// [fields] are the request fields that the server refused.
typedef ActionFailure = ({ActionProblem problem, Set<String> fields});

/// What became of an Undo.
enum UndoResult {
  done,

  /// It was sent, or was being sent, so it may be recorded.
  attempted,

  /// The phone cannot be written, so the change stays.
  notSaved,
}

/// A change kept on the phone. With a [problem] it is not sent until the
/// photographer discards it: its own, or [ActionProblem.earlierPending] when an
/// earlier change of the roll holds it. Without one it is still to be sent.
/// [action] and [input] are null for an add, which has [added],
/// and when the app does not know them. [titles] names the gear or stock chosen,
/// by ID. [neverAdded] marks a change of a roll whose add was removed, so that
/// the roll never existed.
typedef KeptChange = ({
  String id,
  List<String> rollIds,
  RollAction? action,
  ActionInput? input,
  NewRolls? added,
  Map<String, String> titles,
  ActionProblem? problem,
  Set<String> fields,
  bool neverAdded,
});
