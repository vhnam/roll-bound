import 'package:flutter/foundation.dart';

import 'package:rollbound/data/repositories/gear_repository.dart';
import 'package:rollbound/domain/models/camera.dart';
import 'package:rollbound/domain/models/gear.dart';
import 'package:rollbound/domain/models/lens.dart';
import 'package:rollbound/ui/core/copied_list.dart';

/// One kind of gear as last read, and those that match the search.
class GearList<T extends OwnedGear> extends CopiedList<T> {
  GearList._(super.fetch, super.saved, this._search, super.notify)
    : super(order: compareGear);

  final String Function() _search;

  /// Null until a read succeeds, which is not the same as empty.
  bool get read => list != null;

  /// Ordered by brand and model.
  List<T> get items => list ?? const [];

  List<T> get matches => [
    for (final item in items)
      if (item.matches(_search())) item,
  ];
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

  bool isLoaded(Camera camera) => _repository.isLoaded(camera);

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
