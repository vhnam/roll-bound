import 'package:material_ui/material_ui.dart';

import 'package:rollbound/domain/models/gear.dart';
import 'package:rollbound/ui/core/design/app_badge.dart';
import 'package:rollbound/ui/core/design/field_row.dart';
import 'package:rollbound/ui/core/design/section.dart';
import 'package:rollbound/ui/core/design/shell.dart';
import 'package:rollbound/ui/core/design/tokens.dart';
import 'package:rollbound/ui/core/format.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';
import 'package:rollbound/ui/core/saved_copy_time.dart';

/// A field's key name, label and value, null when it was not recorded.
typedef GearField = (String, String, String?);

/// What a camera's and a lens's details share: the title over [sections], then
/// the ownership and purchase of [item]. Nothing is changed here.
class GearDetails extends StatelessWidget {
  const GearDetails({
    super.key,
    required this.item,
    required this.sections,
    this.serialNumber,
    this.savedAt,
  });

  final OwnedGear item;
  final List<Widget> sections;

  /// For the ownership card, when the specifications do not show it.
  final String? serialNumber;

  /// When [item] was read, while it is the phone's copy.
  final DateTime? savedAt;

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    final theme = Theme.of(context);
    final locale = Localizations.localeOf(context).languageCode;
    final price = item.purchasePrice;
    return Scaffold(
      appBar: AppBar(),
      body: PageBody(
        child: ListView(
          key: const Key('gear-details'),
          padding: const EdgeInsets.all(Space.lg),
          children: [
            SavedCopyTime(savedAt),
            // Not in the app bar, which cuts a long title off.
            Semantics(
              header: true,
              child: Text(item.title, style: theme.textTheme.headlineSmall),
            ),
            if (item.nickname != null) Text('${item.brand} ${item.model}'),
            if (!item.owned) ...[
              const SizedBox(height: Space.sm),
              Align(
                alignment: AlignmentDirectional.centerStart,
                child: AppBadge(text.previouslyOwned),
              ),
            ],
            const SizedBox(height: Space.md),
            ...sections,
            GearFields(text.ownership, [
              (
                'ownership',
                text.status,
                item.owned ? text.owned : text.previouslyOwned,
              ),
              ('serialNumber', text.serialNumber, serialNumber),
              (
                'condition',
                text.condition,
                item.condition == null
                    ? null
                    : text.conditionName(item.condition!),
              ),
              (
                'purchaseDate',
                text.purchaseDate,
                item.purchaseDate == null
                    ? null
                    : formatDate(item.purchaseDate!, locale),
              ),
              (
                'purchasePrice',
                text.purchasePrice,
                price == null
                    ? null
                    : formatMoney(price.amount, price.currency, locale),
              ),
              // shortcut: Markdown shown as written, as roll notes are.
              ('notes', text.notes, item.notes),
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
}

/// A card of fields. A value that was not recorded has no row.
class GearFields extends StatelessWidget {
  const GearFields(this.title, this.fields, {super.key});

  final String title;
  final List<GearField> fields;

  @override
  Widget build(BuildContext context) => Section(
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
}

/// A card of short values, such as aperture markings.
class GearChips extends StatelessWidget {
  const GearChips(this.title, this.values, {super.key});

  final String title;
  final List<String> values;

  @override
  Widget build(BuildContext context) => Section(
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
