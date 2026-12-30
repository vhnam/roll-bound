import 'package:flutter/foundation.dart';

import 'package:rollbound/data/repositories/gear_repository.dart';
import 'package:rollbound/domain/models/camera.dart';
import 'package:rollbound/domain/models/gear.dart';

/// The cameras as last read.
class GearViewModel extends ChangeNotifier {
  GearViewModel({required this._repository});

  final GearRepository _repository;
  List<Camera>? _cameras;
  bool _fetching = false;
  bool _disposed = false;

  /// Null until a read succeeds, which is not the same as empty.
  bool get read => _cameras != null;
  bool get fetching => _fetching;

  /// Ordered by brand and model.
  List<Camera> get cameras => _cameras ?? const [];

  /// False when the cameras could not be read; what was read before stays.
  Future<bool> load() async {
    _fetching = true;
    _notify();
    var read = false;
    try {
      _cameras = await _repository.fetchCameras()
        ..sort(compareGear);
      read = true;
    } catch (_) {
      // No connection, or an answer that is not a camera list.
    }
    _fetching = false;
    _notify();
    return read;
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
