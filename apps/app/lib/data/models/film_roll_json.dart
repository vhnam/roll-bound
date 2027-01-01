import 'package:rollbound/domain/models/film_roll.dart';

// The fields the app shows of `filmRollSchema`, in packages/contracts.

Money? moneyFromJson(Object? json) => json == null
    ? null
    : (
        amount: (json as Map)['amount'].toString(),
        currency: json['currency'] as String,
      );

FilmRoll filmRollFromJson(Map<String, dynamic> json) => FilmRoll(
  id: json['id'] as String,
  shortId: json['shortId'] as String?,
  createdAt: json['createdAt'] as String,
  status: json['status'] as String,
  version: json['version'] as int,
  format: json['format'] as String,
  filmStockId: json['filmStockId'] as String,
  stockBrand: json['stock']['brand'] as String,
  stockName: json['stock']['name'] as String,
  stockManufacturer: json['stock']['manufacturer'] as String?,
  stockArchived: json['stock']['status'] == 'archived',
  exposureCapacity: json['exposureCapacity'] as int?,
  notes: json['notes'] as String?,
  receivedDate: json['receivedDate'] as String?,
  source: json['source'] as String?,
  purchasePrice: moneyFromJson(json['purchasePrice']),
  expiryYear: json['expiryYear'] as int?,
  expiryMonth: json['expiryMonth'] as int?,
  shootingIso: json['shootingIso'] as int?,
  process: json['process'] as String?,
  developmentLabId: json['developmentLabId'] as String?,
  developmentLabName: json['developmentLabName'] as String?,
  selfDeveloped: json['selfDeveloped'] as bool,
  submissionDate: json['submissionDate'] as String?,
  pushPull: json['pushPull'] as int,
  negativeCode: json['negativeCode'] as String?,
  processingNotes: json['processingNotes'] as String?,
  developedDate: json['developedDate'] as String?,
  processingCost: moneyFromJson(json['processingCost']),
  loading: json['loading'] == null
      ? null
      : _loading(json['loading'] as Map<String, dynamic>),
  scans: [
    for (final scan in json['scans'] as List)
      _scan(scan as Map<String, dynamic>),
  ],
);

Loading _loading(Map<String, dynamic> json) => Loading(
  id: json['id'] as String,
  cameraId: json['cameraId'] as String,
  open: json['open'] as bool,
  cameraTitle: json['cameraTitle'] as String,
  cameraFormat: json['cameraFormat'] as String,
  cameraMountName: json['cameraMountName'] as String?,
  lenses: [
    for (final lens in json['lenses'] as List)
      (
        id: (lens as Map)['id'] as String,
        title: lens['title'] as String,
        mountName: lens['mountName'] as String?,
      ),
  ],
  loadedDate: json['loadedDate'] as String?,
  unloadedDate: json['unloadedDate'] as String?,
  exposedFrames: json['exposedFrames'] as int?,
  shootingNotes: json['shootingNotes'] as String?,
);

Scan _scan(Map<String, dynamic> json) => Scan(
  id: json['id'] as String,
  method: json['method'] as String,
  labId: json['labId'] as String?,
  labName: json['labName'] as String?,
  labArchived: json['labStatus'] == 'archived',
  selfScanned: json['selfScanned'] as bool,
  scannerId: json['scannerId'] as String?,
  scannerName: json['scannerName'] as String?,
  scannerArchived: json['scannerStatus'] == 'archived',
  scanDate: json['scanDate'] as String?,
  cost: moneyFromJson(json['cost']),
  notes: json['notes'] as String?,
);
