import 'package:rollbound/domain/models/film_roll.dart';

/// What the inventory rules read of a camera or lens: the web's `gear-inventory`.
mixin OwnedGear {
  String get id;
  String get brand;
  String get model;

  String? get nickname;
  String? get serialNumber;

  /// Null when not recorded.
  String? get purchaseDate;
  Money? get purchasePrice;
  String? get condition;
  String? get notes;
  bool get favorite;

  /// False once marked as no longer owned.
  bool get owned;

  /// The photographer's own name, else brand and model.
  String get title => nickname ?? '$brand $model';

  /// Every serial number on the item, else empty.
  String get serialNumbers;

  /// Brand and model, the own name or a serial number, ignoring case and extra
  /// spaces.
  bool matches(String search) {
    final needle = _normalize(search);
    return [
      '$brand $model',
      ?nickname,
      serialNumbers,
    ].any((field) => _normalize(field).contains(needle));
  }
}

String _normalize(String value) =>
    value.trim().toLowerCase().replaceAll(RegExp(r'\s+'), ' ');

/// Brand and model, then ID.
// shortcut: digits compare as text, unlike the web's collator; compare numbers
// when a list reads out of order.
int compareGear(OwnedGear first, OwnedGear second) {
  String name(OwnedGear item) => '${item.brand} ${item.model}'.toLowerCase();
  final order = name(first).compareTo(name(second));
  return order != 0 ? order : first.id.compareTo(second.id);
}

/// Items with the same title, brand, model and serial numbers get the end of
/// their ID, long enough to differ.
Map<String, String> shortIds(Iterable<OwnedGear> items) {
  final groups = <String, List<OwnedGear>>{};
  for (final item in items) {
    final key = [
      item.title,
      item.brand,
      item.model,
      item.serialNumbers,
    ].map(_normalize).join('\u0000');
    (groups[key] ??= []).add(item);
  }
  final result = <String, String>{};
  for (final group in groups.values) {
    if (group.length < 2) continue;
    String end(OwnedGear item, int length) => item.id.length <= length
        ? item.id
        : item.id.substring(item.id.length - length);
    var length = 4;
    while ({for (final item in group) end(item, length)}.length <
        group.length) {
      length++;
    }
    for (final item in group) {
      result[item.id] = end(item, length);
    }
  }
  return result;
}
