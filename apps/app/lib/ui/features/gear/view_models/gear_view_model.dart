import 'package:flutter/foundation.dart';

import 'package:rollbound/data/repositories/gear_repository.dart';
import 'package:rollbound/data/repositories/saved_copy.dart';
import 'package:rollbound/domain/models/camera.dart';
import 'package:rollbound/domain/models/gear.dart';
import 'package:rollbound/domain/models/lens.dart';

/// One kind of gear as last read, and those that match the search.
class GearList<T extends OwnedGear> {
  GearList._(this._fetch, this._saved, this._search, this._notify);

  final Future<List<T>> Function() _fetch;
  final Copied<T>? Function() _saved;
  final String Function() _search;
  final VoidCallback _notify;
  List<T>? _items;
  bool _fetching = false;
  DateTime? _savedAt;

  /// When [items] were read, while they are the phone's copy.
  DateTime? get savedAt => _savedAt;

  /// Null until a read succeeds, which is not the same as empty.
  bool get read => _items != null;
  bool get fetching => _fetching;

  /// Ordered by brand and model.
  List<T> get items => _items ?? const [];

  List<T> get matches => [
    for (final item in items)
      if (item.matches(_search())) item,
  ];

  /// False when the list could not be read; what was read before stays.
  Future<bool> load() async {
    if (_items == null) {
      if (_saved() case final kept?) {
        _items = kept.list..sort(compareGear);
        _savedAt = kept.readAt;
      }
    }
    _fetching = true;
    _notify();
    var read = false;
    try {
      _items = await _fetch()
        ..sort(compareGear);
      _savedAt = null;
      read = true;
    } catch (_) {
      // No connection, or an answer that is not a gear list.
      _savedAt = _saved()?.readAt;
    }
    _fetching = false;
    _notify();
    return read;
  }
}

/// The cameras and lenses, each read on its own.
class GearViewModel extends ChangeNotifier {
  GearViewModel({required this._repository});

  final GearRepository _repository;
  bool _disposed = false;

  String _search = '';

  String get search => _search;

  set search(String value) {
    _search = value;
    _notify();
  }

  late final cameras = GearList<Camera>._(
    _repository.fetchCameras,
    _repository.savedCameras,
    () => _search,
    _notify,
  );
  late final lenses = GearList<Lens>._(
    _repository.fetchLenses,
    _repository.savedLenses,
    () => _search,
    _notify,
  );

  /// Reads again what is not being read.
  void loadIdle() {
    for (final list in [cameras, lenses]) {
      if (!list.fetching) list.load();
    }
  }

  void _notify() {
    if (!_disposed) notifyListeners();
  }

  @override
  void dispose() {
    _disposed = true;
    super.dispose();
  }
}
