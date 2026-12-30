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

class FilmRoll {
  FilmRoll({
    required this.id,
    required this.shortId,
    required this.createdAt,
    required this.status,
    required this.format,
    required this.stockBrand,
    required this.stockName,
    required this.stockManufacturer,
    required this.notes,
    required this.receivedDate,
    required this.source,
    required this.process,
    required this.developmentLabName,
    required this.submissionDate,
    required this.negativeCode,
    required this.processingNotes,
    required this.developedDate,
    required this.stockArchived,
    required this.selfDeveloped,
    required this.exposureCapacity,
    required this.expiryYear,
    required this.expiryMonth,
    required this.shootingIso,
    required this.pushPull,
    required this.purchasePrice,
    required this.processingCost,
    required this.loading,
    required this.scans,
  });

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
  Loading({
    required this.cameraTitle,
    required this.cameraFormat,
    required this.cameraMountName,
    required this.loadedDate,
    required this.unloadedDate,
    required this.shootingNotes,
    required this.exposedFrames,
    required this.lenses,
  });

  final String cameraTitle, cameraFormat;
  final String? cameraMountName, loadedDate, unloadedDate, shootingNotes;
  final int? exposedFrames;
  final List<({String title, String? mountName})> lenses;
}

class Scan {
  Scan({
    required this.method,
    required this.labName,
    required this.scannerName,
    required this.scanDate,
    required this.notes,
    required this.labArchived,
    required this.selfScanned,
    required this.scannerArchived,
    required this.cost,
  });

  final String method;
  final String? labName, scannerName, scanDate, notes;
  final bool labArchived, selfScanned, scannerArchived;
  final Money? cost;
}
