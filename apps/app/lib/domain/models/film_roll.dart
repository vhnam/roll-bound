const rollStatuses = [
  'inStock',
  'loaded',
  'exposed',
  'sentToLab',
  'developed',
  'discarded',
];

/// The contract's `FILM_PROCESSES`.
const filmProcesses = ['C-41', 'E-6', 'ECN-2', 'blackAndWhite', 'other'];

enum ExpiryStatus { expired, expiresSoon }

typedef Money = ({String amount, String currency});

/// The available rolls inside the warning period, one list for each stock and
/// format, the earliest expiry first.
List<List<FilmRoll>> expiringSoon(List<FilmRoll> rolls, DateTime today) {
  final soon = [
    for (final roll in rolls)
      if (roll.status == 'inStock' &&
          roll.expiryStatus(today) == ExpiryStatus.expiresSoon)
        roll,
  ]..sort((first, second) => first._expiryOrder - second._expiryOrder);
  final groups = <(String, String), List<FilmRoll>>{};
  for (final roll in soon) {
    (groups[(roll.filmStockId, roll.format)] ??= []).add(roll);
  }
  String name(List<FilmRoll> group) =>
      '${group.first.stockBrand} ${group.first.stockName} ${group.first.format}'
          .toLowerCase();
  return groups.values.toList()
    ..sort((first, second) => name(first).compareTo(name(second)));
}

class FilmRoll {
  FilmRoll({
    required this.id,
    required this.shortId,
    required this.createdAt,
    required this.status,
    required this.version,
    required this.format,
    required this.filmStockId,
    required this.stockBrand,
    required this.stockName,
    required this.stockManufacturer,
    required this.notes,
    required this.receivedDate,
    required this.source,
    required this.process,
    required this.developmentLabId,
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

  final String id, createdAt, status, format, stockBrand, stockName;

  /// Null for a roll not yet sent: the server assigns it.
  final String? shortId;
  final String filmStockId;
  final String? stockManufacturer, notes, receivedDate, source, process;
  final String? developmentLabId;
  final String? developmentLabName, submissionDate, negativeCode;
  final String? processingNotes, developedDate;
  final bool stockArchived, selfDeveloped;

  /// Sent with an action, so that a change made elsewhere is not overwritten.
  final int version;
  final int? exposureCapacity, expiryYear, expiryMonth, shootingIso;
  final int pushPull;
  final Money? purchasePrice, processingCost;
  final Loading? loading;
  final List<Scan> scans;

  /// Months since year 0, for a roll whose month is recorded.
  int get _expiryOrder => expiryYear! * 12 + expiryMonth!;

  /// “03/2027” or “2027”, as printed on the box.
  String? get expiryLabel => switch ((expiryYear, expiryMonth)) {
    (null, _) => null,
    (final year?, null) => '$year',
    (final year?, final month?) => '${'$month'.padLeft(2, '0')}/$year',
  };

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
    // Only a roll that can still be shot is about to miss its date.
    final canShoot = status == 'inStock' || status == 'loaded';
    return !canShoot || end.isAfter(warning) ? null : ExpiryStatus.expiresSoon;
  }

  /// Whole days since a lab took the roll; null for no date or a later one.
  int? daysSinceSubmission(DateTime today) {
    if (submissionDate == null) return null;
    // Both in UTC, so that no daylight saving shift can leave a short day.
    final days = DateTime.utc(
      today.year,
      today.month,
      today.day,
    ).difference(DateTime.parse('${submissionDate}T00:00:00Z')).inDays;
    return days < 0 ? null : days;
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
    required this.id,
    required this.cameraId,
    required this.open,
    required this.cameraTitle,
    required this.cameraFormat,
    required this.cameraMountName,
    required this.loadedDate,
    required this.unloadedDate,
    required this.shootingNotes,
    required this.exposedFrames,
    required this.lenses,
  });

  final String id, cameraId, cameraTitle, cameraFormat;
  final bool open;
  final String? cameraMountName, loadedDate, unloadedDate, shootingNotes;
  final int? exposedFrames;
  final List<({String id, String title, String? mountName})> lenses;
}

class Scan {
  Scan({
    required this.id,
    required this.method,
    required this.labId,
    required this.labName,
    required this.scannerId,
    required this.scannerName,
    required this.scanDate,
    required this.notes,
    required this.labArchived,
    required this.selfScanned,
    required this.scannerArchived,
    required this.cost,
  });

  final String id, method;
  final String? labId, labName, scannerId, scannerName, scanDate, notes;
  final bool labArchived, selfScanned, scannerArchived;
  final Money? cost;
}
