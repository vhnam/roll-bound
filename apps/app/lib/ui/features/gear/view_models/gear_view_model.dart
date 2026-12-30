import 'package:flutter/foundation.dart';

import 'package:rollbound/data/repositories/gear_repository.dart';
import 'package:rollbound/domain/models/camera.dart';
import 'package:rollbound/domain/models/gear.dart';
import 'package:rollbound/domain/models/lens.dart';

/// One kind of gear as last read.
class GearList<T extends OwnedGear> {
  GearList._(this._fetch, this._notify);

  final Future<List<T>> Function() _fetch;
  final VoidCallback _notify;
  List<T>? _items;
  bool _fetching = false;

  /// Null until a read succeeds, which is not the same as empty.
  bool get read => _items != null;
  bool get fetching => _fetching;

  /// Ordered by brand and model.
  List<T> get items => _items ?? const [];

  /// False when the list could not be read; what was read before stays.
  Future<bool> load() async {
    _fetching = true;
    _notify();
    var read = false;
    try {
      _items = await _fetch()
        ..sort(compareGear);
      read = true;
    } catch (_) {
      // No connection, or an answer that is not a gear list.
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

  late final cameras = GearList<Camera>._(_repository.fetchCameras, _notify);
  late final lenses = GearList<Lens>._(_repository.fetchLenses, _notify);

  /// Reads what has not been read and is not being read.
  void loadUnread() {
    for (final list in [cameras, lenses]) {
      if (!list.read && !list.fetching) list.load();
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
