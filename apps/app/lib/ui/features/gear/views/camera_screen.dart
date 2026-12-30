import 'package:material_ui/material_ui.dart';

import 'package:rollbound/domain/models/camera.dart';
import 'package:rollbound/ui/core/design/app_badge.dart';
import 'package:rollbound/ui/core/design/field_row.dart';
import 'package:rollbound/ui/core/design/section.dart';
import 'package:rollbound/ui/core/design/tokens.dart';
import 'package:rollbound/ui/core/format.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';

void openCamera(BuildContext context, Camera camera) => Navigator.of(
  context,
).push(MaterialPageRoute<void>(builder: (_) => CameraScreen(camera: camera)));

/// Everything recorded about one camera, as the list read it. Nothing is changed
/// here.
class CameraScreen extends StatelessWidget {
  const CameraScreen({super.key, required this.camera});

  final Camera camera;

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    final theme = Theme.of(context);
    final locale = Localizations.localeOf(context).languageCode;
    final lens = camera.builtInLens;
    final price = camera.purchasePrice;
    final speeds = [
      ...camera.shutterSpeeds.map(formatSpeed),
      if (camera.hasBulb) 'B',
      if (camera.hasTime) 'T',
    ];
    return Scaffold(
      appBar: AppBar(),
      body: SafeArea(
        child: ListView(
          key: const Key('camera-details'),
          padding: const EdgeInsets.all(Space.lg),
          children: [
            // Not in the app bar, which cuts a long title off.
            Semantics(
              header: true,
              child: Text(camera.title, style: theme.textTheme.headlineSmall),
            ),
            if (camera.nickname != null)
              Text('${camera.brand} ${camera.model}'),
            if (!camera.owned) ...[
              const SizedBox(height: Space.sm),
              Align(
                alignment: AlignmentDirectional.centerStart,
                child: AppBadge(text.previouslyOwned),
              ),
            ],
            const SizedBox(height: Space.md),
            _fields(text.specifications, [
              ('brand', text.brand, camera.brand),
              ('model', text.model, camera.model),
              ('nickname', text.nickname, camera.nickname),
              (
                'format',
                text.format,
                text.formatName(selectKey(camera.format)),
              ),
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
              _chips('markings', text.apertureMarkings, [
                for (final aperture in lens.apertures) 'f/$aperture',
              ]),
            if (speeds.isNotEmpty) _chips('speeds', text.shutterSpeeds, speeds),
            _fields(text.ownership, [
              (
                'ownership',
                text.status,
                camera.owned ? text.owned : text.previouslyOwned,
              ),
              (
                'condition',
                text.condition,
                camera.condition == null
                    ? null
                    : text.conditionName(camera.condition!),
              ),
              (
                'purchaseDate',
                text.purchaseDate,
                camera.purchaseDate == null
                    ? null
                    : formatDate(camera.purchaseDate!, locale),
              ),
              (
                'purchasePrice',
                text.purchasePrice,
                price == null
                    ? null
                    : formatMoney(price.amount, price.currency, locale),
              ),
              // shortcut: Markdown shown as written, as roll notes are.
              ('notes', text.notes, camera.notes),
            ]),
            const SizedBox(height: Space.md),
            Text(
              text.gearOnWeb,
              style: theme.textTheme.bodyMedium!.copyWith(
                color: theme.colorScheme.onSurfaceVariant,
              ),
            ),
          ],
        ),
      ),
    );
  }

  /// A value that was not recorded has no row.
  Widget _fields(String title, List<(String, String, String?)> fields) =>
      Section(
        title: title,
        divided: true,
        children: [
          for (final (name, label, value) in fields)
            if (value != null)
              FieldRow(
                key: Key('field-$name'),
                label: label,
                stacked: FieldRow.isLong(value),
                child: Text(value),
              ),
        ],
      );

  Widget _chips(String name, String title, List<String> values) => Section(
    key: Key('section-$name'),
    title: title,
    children: [
      Wrap(
        spacing: Space.sm,
        runSpacing: Space.sm,
        children: [
          for (final value in values) AppBadge(value, tone: BadgeTone.outline),
        ],
      ),
    ],
  );
}
