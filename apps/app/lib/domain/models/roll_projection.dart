import 'package:rollbound/domain/models/camera.dart';
import 'package:rollbound/domain/models/film_roll.dart';
import 'package:rollbound/domain/models/lab.dart';
import 'package:rollbound/domain/models/lens.dart';
import 'package:rollbound/domain/models/new_rolls.dart';
import 'package:rollbound/domain/models/roll_action.dart';
import 'package:rollbound/domain/models/scanner.dart';

/// Choices available when deriving a pending roll.
typedef ActionChoices = ({
  List<Camera> cameras,
  List<Lens> lenses,
  List<Lab> labs,
  List<Scanner> scanners,
});

typedef RollStock = ({
  String brand,
  String name,
  String? manufacturer,
  bool archived,
});

/// A new roll has no short ID until the server assigns it.
FilmRoll pendingRoll(
  String id,
  NewRolls input,
  RollStock stock,
  String createdAt,
) => FilmRoll(
  id: id,
  shortId: null,
  createdAt: createdAt,
  status: 'inStock',
  version: 1,
  format: input.format,
  filmStockId: input.filmStockId,
  stockBrand: stock.brand,
  stockName: stock.name,
  stockManufacturer: stock.manufacturer,
  stockArchived: stock.archived,
  exposureCapacity: input.exposureCapacity,
  expiryYear: input.expiryYear,
  expiryMonth: input.expiryMonth,
  source: input.source,
  purchasePrice: input.purchasePrice,
  notes: null,
  receivedDate: null,
  shootingIso: null,
  process: null,
  developmentLabId: null,
  developmentLabName: null,
  selfDeveloped: false,
  submissionDate: null,
  pushPull: 0,
  negativeCode: null,
  processingNotes: null,
  developedDate: null,
  processingCost: null,
  loading: null,
  scans: const [],
);

String? _labName(String? id, FilmRoll roll, ActionChoices choices) =>
    choices.labs.where((lab) => lab.id == id).firstOrNull?.name ??
    (id == roll.developmentLabId ? roll.developmentLabName : null);

/// Names of the records chosen for the action, kept even if they are deleted later.
Map<String, String> chosenTitles(
  ActionInput input,
  ActionChoices choices,
  FilmRoll roll,
) => switch (input) {
  LoadInput() => {
    for (final camera in choices.cameras)
      if (camera.id == input.cameraId) camera.id: camera.title,
    for (final lens in choices.lenses)
      if (input.lensIds.contains(lens.id)) lens.id: lens.title,
  },
  DevelopmentInput() => {
    ?input.developmentLabId: ?_labName(input.developmentLabId, roll, choices),
  },
  ScanInput() => {
    for (final lab in choices.labs)
      if (lab.id == input.labId) lab.id: lab.name,
    for (final scanner in choices.scanners)
      if (scanner.id == input.scannerId) scanner.id: scanner.name,
  },
  _ => const {},
};

/// Apply one pending action to the displayed roll. The server copy stays intact.
FilmRoll rollAfter(FilmRoll roll, ActionInput input, ActionChoices choices) {
  final development = input is DevelopmentInput ? input : null;
  final loading = switch ((input, roll.loading)) {
    (final LoadInput load, _) => _loadingAfter(load, choices),
    (final UnloadInput unload, final current?) => _closeLoading(
      current,
      unload.unloadedDate,
      unload.exposedFrames,
      unload.shootingNotes,
    ),
    (final DiscardInput discard, final current?) when roll.status == 'loaded' =>
      _closeLoading(
        current,
        discard.unloadedDate,
        current.exposedFrames,
        current.shootingNotes,
      ),
    (_, final current) => current,
  };
  return FilmRoll(
    id: roll.id,
    shortId: roll.shortId,
    createdAt: roll.createdAt,
    status: switch (input.action) {
      RollAction.load => 'loaded',
      RollAction.unload => 'exposed',
      RollAction.discard => 'discarded',
      RollAction.returnToStock => 'inStock',
      RollAction.sendToLab => 'sentToLab',
      RollAction.markDeveloped => 'developed',
      RollAction.addScan => roll.status,
    },
    version: roll.version + 1,
    format: roll.format,
    filmStockId: roll.filmStockId,
    stockBrand: roll.stockBrand,
    stockName: roll.stockName,
    stockManufacturer: roll.stockManufacturer,
    stockArchived: roll.stockArchived,
    exposureCapacity: roll.exposureCapacity,
    expiryYear: roll.expiryYear,
    expiryMonth: roll.expiryMonth,
    source: roll.source,
    purchasePrice: roll.purchasePrice,
    receivedDate: roll.receivedDate,
    notes: input is DiscardInput
        ? [roll.notes, input.reason].nonNulls.join('\n\n')
        : roll.notes,
    shootingIso: input is LoadInput ? input.shootingIso : roll.shootingIso,
    process: development == null ? roll.process : development.process,
    developmentLabId: development == null
        ? roll.developmentLabId
        : development.developmentLabId,
    developmentLabName: development == null
        ? roll.developmentLabName
        : _labName(development.developmentLabId, roll, choices),
    selfDeveloped: development == null
        ? roll.selfDeveloped
        : development.selfDeveloped,
    submissionDate: development == null
        ? roll.submissionDate
        : development.submissionDate,
    pushPull: development == null ? roll.pushPull : development.pushPull,
    negativeCode: development == null
        ? roll.negativeCode
        : development.negativeCode,
    processingNotes: development == null
        ? roll.processingNotes
        : development.processingNotes,
    developedDate: development == null
        ? roll.developedDate
        : development.developedDate,
    processingCost: development == null
        ? roll.processingCost
        : development.processingCost,
    loading: loading,
    scans: [...roll.scans, if (input is ScanInput) _scanAfter(input, choices)],
  );
}

Loading _closeLoading(
  Loading loading,
  String? date,
  int? frames,
  String? notes,
) => Loading(
  id: loading.id,
  cameraId: loading.cameraId,
  cameraTitle: loading.cameraTitle,
  cameraFormat: loading.cameraFormat,
  cameraMountName: loading.cameraMountName,
  lenses: loading.lenses,
  loadedDate: loading.loadedDate,
  unloadedDate: date,
  exposedFrames: frames,
  shootingNotes: notes,
  open: false,
);

Loading _loadingAfter(LoadInput input, ActionChoices choices) {
  final camera = choices.cameras
      .where((camera) => camera.id == input.cameraId)
      .firstOrNull;
  return Loading(
    id: input.sessionId,
    cameraId: input.cameraId,
    cameraTitle: camera?.title ?? '',
    cameraFormat: camera?.format ?? '',
    cameraMountName: camera?.mountName,
    lenses: [
      for (final id in input.lensIds)
        (
          id: id,
          title:
              choices.lenses
                  .where((lens) => lens.id == id)
                  .firstOrNull
                  ?.title ??
              '',
          mountName: choices.lenses
              .where((lens) => lens.id == id)
              .firstOrNull
              ?.mountName,
        ),
    ],
    loadedDate: input.loadedDate,
    unloadedDate: null,
    exposedFrames: null,
    shootingNotes: null,
    open: true,
  );
}

Scan _scanAfter(ScanInput input, ActionChoices choices) {
  final lab = choices.labs.where((lab) => lab.id == input.labId).firstOrNull;
  final scanner = choices.scanners
      .where((scanner) => scanner.id == input.scannerId)
      .firstOrNull;
  return Scan(
    id: input.scanId,
    method: input.method,
    labId: input.labId,
    labName: lab?.name,
    labArchived: lab?.archived ?? false,
    selfScanned: input.selfScanned,
    scannerId: input.scannerId,
    scannerName: scanner?.name,
    scannerArchived: scanner?.archived ?? false,
    scanDate: input.scanDate,
    notes: input.notes,
    cost: input.cost,
  );
}
