// The fields the app shows of `filmRollSchema`, in packages/contracts.

const rollStatuses = [
  'inStock',
  'loaded',
  'exposed',
  'sentToLab',
  'developed',
  'discarded',
];

enum ExpiryStatus { expired, expiresSoon }

typedef Money = ({String amount, String currency});

Money? _money(Object? json) => json == null
    ? null
    : (
        amount: (json as Map)['amount'].toString(),
        currency: json['currency'] as String,
      );

class FilmRoll {
  FilmRoll.fromJson(Map<String, dynamic> json)
    : id = json['id'] as String,
      shortId = json['shortId'] as String,
      createdAt = json['createdAt'] as String,
      status = json['status'] as String,
      format = json['format'] as String,
      stockBrand = json['stock']['brand'] as String,
      stockName = json['stock']['name'] as String,
      stockManufacturer = json['stock']['manufacturer'] as String?,
      stockArchived = json['stock']['status'] == 'archived',
      exposureCapacity = json['exposureCapacity'] as int?,
      notes = json['notes'] as String?,
      receivedDate = json['receivedDate'] as String?,
      source = json['source'] as String?,
      purchasePrice = _money(json['purchasePrice']),
      expiryYear = json['expiryYear'] as int?,
      expiryMonth = json['expiryMonth'] as int?,
      shootingIso = json['shootingIso'] as int?,
      process = json['process'] as String?,
      developmentLabName = json['developmentLabName'] as String?,
      selfDeveloped = json['selfDeveloped'] as bool,
      submissionDate = json['submissionDate'] as String?,
      pushPull = json['pushPull'] as int,
      negativeCode = json['negativeCode'] as String?,
      processingNotes = json['processingNotes'] as String?,
      developedDate = json['developedDate'] as String?,
      processingCost = _money(json['processingCost']),
      loading = json['loading'] == null
          ? null
          : Loading.fromJson(json['loading'] as Map<String, dynamic>),
      scans = [
        for (final scan in json['scans'] as List)
          Scan.fromJson(scan as Map<String, dynamic>),
      ];

  final String id, shortId, createdAt, status, format, stockBrand, stockName;
  final String? stockManufacturer, notes, receivedDate, source, process;
  final String? developmentLabName, submissionDate, negativeCode;
  final String? processingNotes, developedDate;
  final bool stockArchived, selfDeveloped;
  final int? exposureCapacity, expiryYear, expiryMonth, shootingIso;
  final int pushPull;
  final Money? purchasePrice, processingCost;
  final Loading? loading;
  final List<Scan> scans;

  /// “03/2027” or “2027”, as printed on the box.
  String? get expiryLabel => expiryYear == null
      ? null
      : '${expiryMonth == null ? '' : '${'$expiryMonth'.padLeft(2, '0')}/'}'
            '$expiryYear';

  /// The web's rules. A year without a month is not judged.
  ExpiryStatus? expiryStatus(DateTime today) {
    final year = expiryYear, month = expiryMonth;
    if (year == null || month == null) return null;
    // Day 0 of the next month is this month's last day.
    final end = DateTime(year, month + 1, 0);
    if (end.isBefore(DateTime(today.year, today.month, today.day))) {
      return ExpiryStatus.expired;
    }
    final lastDay = DateTime(today.year, today.month + 4, 0).day;
    final warning = DateTime(
      today.year,
      today.month + 3,
      today.day < lastDay ? today.day : lastDay,
    );
    return end.isAfter(warning) ? null : ExpiryStatus.expiresSoon;
  }

  bool matches(String search) =>
      [
            shortId,
            '$stockBrand $stockName',
            stockManufacturer,
            negativeCode,
            developmentLabName,
            for (final scan in scans) scan.labName,
            loading?.cameraTitle,
          ].nonNulls
          // A line break, so a search cannot run from one field into the next.
          .join('\n')
          .toLowerCase()
          .contains(search.trim().toLowerCase());
}

class Loading {
  Loading.fromJson(Map<String, dynamic> json)
    : cameraTitle = json['cameraTitle'] as String,
      cameraFormat = json['cameraFormat'] as String,
      cameraMountName = json['cameraMountName'] as String?,
      lenses = [
        for (final lens in json['lenses'] as List)
          (
            title: (lens as Map)['title'] as String,
            mountName: lens['mountName'] as String?,
          ),
      ],
      loadedDate = json['loadedDate'] as String?,
      unloadedDate = json['unloadedDate'] as String?,
      exposedFrames = json['exposedFrames'] as int?,
      shootingNotes = json['shootingNotes'] as String?;

  final String cameraTitle, cameraFormat;
  final String? cameraMountName, loadedDate, unloadedDate, shootingNotes;
  final int? exposedFrames;
  final List<({String title, String? mountName})> lenses;
}

class Scan {
  Scan.fromJson(Map<String, dynamic> json)
    : method = json['method'] as String,
      labName = json['labName'] as String?,
      labArchived = json['labStatus'] == 'archived',
      selfScanned = json['selfScanned'] as bool,
      scannerName = json['scannerName'] as String?,
      scannerArchived = json['scannerStatus'] == 'archived',
      scanDate = json['scanDate'] as String?,
      cost = _money(json['cost']),
      notes = json['notes'] as String?;

  final String method;
  final String? labName, scannerName, scanDate, notes;
  final bool labArchived, selfScanned, scannerArchived;
  final Money? cost;
}
