/// A lab that a roll's development can name. The app only chooses one.
class Lab {
  Lab({
    required this.id,
    required this.name,
    required this.personal,
    required this.favorite,
    required this.archived,
    required this.permanentlyClosed,
    required this.processes,
    required this.pushPull,
    required this.city,
    required this.country,
    this.scannerIds = const {},
    this.defaultScannerId,
  });

  /// The scanner models the lab has, and the one it usually uses.
  final Set<String> scannerIds;
  final String? defaultScannerId;

  final String id, name;

  /// [country] is an ISO 3166-1 code.
  final String? city, country;
  final bool personal, favorite, archived, permanentlyClosed;

  /// The processes the lab is confirmed to run; null when not recorded.
  final List<String>? processes;

  /// "yes", "no" or "unknown".
  final String pushPull;
}

/// The web's rules: active labs, and an archived one only when the roll already
/// names it; favorites first, then public labs, then the photographer's own.
List<Lab> labChoices(List<Lab> labs, String? currentLabId) {
  int group(Lab lab) => lab.favorite
      ? 0
      : lab.personal
      ? 2
      : 1;
  // shortcut: ignores case but not accents, unlike the web's collator; use one
  // when labs with accented names sort wrongly.
  return [
    for (final lab in labs)
      if (!lab.archived || lab.id == currentLabId) lab,
  ]..sort((first, second) {
    final groups = group(first) - group(second);
    return groups != 0
        ? groups
        : first.name.toLowerCase().compareTo(second.name.toLowerCase());
  });
}
