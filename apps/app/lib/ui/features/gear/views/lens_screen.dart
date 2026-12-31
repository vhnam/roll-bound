import 'package:material_ui/material_ui.dart';

import 'package:rollbound/domain/models/lens.dart';
import 'package:rollbound/ui/core/format.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';
import 'package:rollbound/ui/features/gear/views/gear_details.dart';

void openLens(BuildContext context, Lens lens, DateTime? savedAt) =>
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => LensScreen(lens: lens, savedAt: savedAt),
      ),
    );

/// Everything recorded about one lens, as the list read it.
class LensScreen extends StatelessWidget {
  const LensScreen({super.key, required this.lens, this.savedAt});

  final Lens lens;
  final DateTime? savedAt;

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    return GearDetails(
      item: lens,
      savedAt: savedAt,
      serialNumber: lens.serialNumber,
      sections: [
        GearFields(text.specifications, [
          ('brand', text.brand, lens.brand),
          ('model', text.model, lens.model),
          ('nickname', text.nickname, lens.nickname),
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
          ('mount', text.mount, lens.mountName ?? text.unknownMount),
        ]),
        if (lens.apertures.isNotEmpty)
          GearChips(key: const Key('section-markings'), text.apertureMarkings, [
            for (final aperture in lens.apertures) 'f/$aperture',
          ]),
      ],
    );
  }
}
