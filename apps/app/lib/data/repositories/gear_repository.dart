import 'package:rollbound/data/models/camera_json.dart';
import 'package:rollbound/data/models/lens_json.dart';
import 'package:rollbound/data/repositories/roll_queue.dart';
import 'package:rollbound/data/repositories/saved_copy.dart';
import 'package:rollbound/domain/models/camera.dart';
import 'package:rollbound/domain/models/lens.dart';

/// The account's cameras and lenses on the server. It only reads them.
class GearRepository {
  GearRepository(this._copy, this._queue);

  final SavedCopy _copy;
  final RollQueue _queue;

  /// A camera emptied by a pending change is not shown as loaded.
  Camera _camera(Map<String, dynamic> json) => cameraFromJson(
    _queue.freedCameras.contains(json['id'])
        ? {...json, 'loaded': false}
        : json,
  );

  /// Every camera, previously owned ones too. Throws when they cannot be read.
  Future<List<Camera>> fetchCameras() =>
      _copy.fetch(Collection.cameras, '/api/gear/cameras', _camera);

  /// [fetchCameras] as last read on this phone.
  Copied<Camera>? savedCameras() => _copy.saved(Collection.cameras, _camera);

  /// Every lens, previously owned ones too. Throws when they cannot be read.
  Future<List<Lens>> fetchLenses() =>
      _copy.fetch(Collection.lenses, '/api/gear/lenses', lensFromJson);

  /// [fetchLenses] as last read on this phone.
  Copied<Lens>? savedLenses() => _copy.saved(Collection.lenses, lensFromJson);
}
