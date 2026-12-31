import 'package:material_ui/material_ui.dart';

import 'package:rollbound/domain/models/camera.dart';
import 'package:rollbound/ui/core/format.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';
import 'package:rollbound/ui/features/gear/views/gear_details.dart';

void openCamera(BuildContext context, Camera camera, DateTime? savedAt) =>
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => CameraScreen(camera: camera, savedAt: savedAt),
      ),
    );

/// Everything recorded about one camera, as the list read it. Nothing is changed
/// here.
class CameraScreen extends StatelessWidget {
  const CameraScreen({super.key, required this.camera, this.savedAt});

  final Camera camera;
  final DateTime? savedAt;

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    final lens = camera.builtInLens;
    final speeds = [
      ...camera.shutterSpeeds.map(formatSpeed),
      if (camera.hasBulb) 'B',
      if (camera.hasTime) 'T',
    ];
    return GearDetails(
      item: camera,
      savedAt: savedAt,
      sections: [
        GearFields(text.specifications, [
          ('brand', text.brand, camera.brand),
          ('model', text.model, camera.model),
          ('nickname', text.nickname, camera.nickname),
          ('format', text.format, text.formatName(selectKey(camera.format))),
          (
            'serial',
            lens == null ? text.serialNumber : text.cameraSerialNumber,
            camera.serialNumber,
          ),
          (
            'lensType',
            text.lensType,
            lens == null ? text.interchangeableLens : text.fixedLens,
          ),
          if (lens == null)
            ('mount', text.mount, camera.mountName ?? text.unknownMount)
          else ...[
            ('lensName', text.builtInLensName, lens.name),
            (
              'focalLength',
              text.focalLength,
              formatFocalLength(lens.focalMinMm, lens.focalMaxMm),
            ),
            (
              'maxAperture',
              text.maxAperture,
              formatMaxAperture(lens.maxApertureWide, lens.maxApertureTele),
            ),
            ('lensSerial', text.lensSerialNumber, lens.serialNumber),
          ],
        ]),
        if (lens != null && lens.apertures.isNotEmpty)
          GearChips(key: const Key('section-markings'), text.apertureMarkings, [
            for (final aperture in lens.apertures) 'f/$aperture',
          ]),
        if (speeds.isNotEmpty)
          GearChips(
            key: const Key('section-speeds'),
            text.shutterSpeeds,
            speeds,
          ),
      ],
    );
  }
}
