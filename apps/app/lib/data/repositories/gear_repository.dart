import 'package:rollbound/data/models/camera_json.dart';
import 'package:rollbound/data/models/lens_json.dart';
import 'package:rollbound/data/repositories/saved_copy.dart';
import 'package:rollbound/data/services/api_client.dart';
import 'package:rollbound/domain/models/camera.dart';
import 'package:rollbound/domain/models/lens.dart';

/// The account's cameras and lenses on the server. It only reads them.
class GearRepository {
  GearRepository(this._api, this._copy);

  final ApiClient _api;
  final SavedCopy _copy;

  /// Every camera, previously owned ones too. Throws when they cannot be read.
  Future<List<Camera>> fetchCameras() =>
      _copy.fetch(Collection.cameras, '/api/gear/cameras', cameraFromJson);

  /// [fetchCameras] as last read on this phone.
  Copied<Camera>? savedCameras() =>
      _copy.saved(Collection.cameras, cameraFromJson);

  /// Every lens, previously owned ones too. Throws when they cannot be read.
  Future<List<Lens>> fetchLenses() =>
      _api.getList('/api/gear/lenses', lensFromJson);
}
