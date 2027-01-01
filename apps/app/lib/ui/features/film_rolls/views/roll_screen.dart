import 'package:material_ui/material_ui.dart';

import 'package:rollbound/ui/core/design/field_row.dart';
import 'package:rollbound/ui/core/design/section.dart';
import 'package:rollbound/ui/core/design/shell.dart';
import 'package:rollbound/ui/core/design/tokens.dart';
import 'package:rollbound/domain/models/camera.dart';
import 'package:rollbound/domain/models/film_roll.dart';
import 'package:rollbound/domain/models/roll_action.dart';
import 'package:rollbound/ui/features/film_rolls/views/action_screens.dart';
import 'package:rollbound/ui/features/film_rolls/views/roll_changes.dart';
import 'package:rollbound/ui/features/film_rolls/view_models/rolls_view_model.dart';
import 'package:rollbound/ui/features/film_rolls/views/roll_widgets.dart';
import 'package:rollbound/ui/core/format.dart';
import 'package:rollbound/ui/core/stock_link.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';

/// Everything recorded about one roll, in the web's sections.
class RollScreen extends StatelessWidget {
  const RollScreen({super.key, required this.rolls, required this.id});

  final RollsViewModel rolls;
  final String id;

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    return ListenableBuilder(
      listenable: rolls,
      builder: (context, _) {
        final roll = rolls.roll(id);
        return Scaffold(
          appBar: AppBar(),
          body: PageBody(
            child: Column(
              children: [
                SavedCopyNotice(rolls: rolls),
                Expanded(child: _details(context, text, roll)),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _details(
    BuildContext context,
    AppLocalizations text,
    FilmRoll? roll,
  ) => RollsRefresh(
    rolls: rolls,
    child: SingleChildScrollView(
      key: const Key('roll-details'),
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.all(Space.lg),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Over the server's roll, which the discard is decided on.
          if (rolls.attention.any((change) => change.rollIds.contains(id)))
            RollChanges(rolls: rolls, rollId: id),
          UnsentChanges(rolls: rolls, rollId: id),
          if (roll != null)
            ..._sections(context, text, roll)
          else if (rolls.attention.any(
            (change) => change.neverAdded && change.rollIds.contains(id),
          ))
            Text(text.rollNeverAdded, key: const Key('roll-never-added'))
          // Rolls of an add that was not sent are not gone.
          else if (!rolls.attention.any(
            (change) => change.added != null && change.rollIds.contains(id),
          ))
            Text(text.rollGone, key: const Key('roll-gone')),
        ],
      ),
    ),
  );

  Widget _actionButton(
    BuildContext context,
    AppLocalizations text,
    String rollId,
    RollAction action,
  ) {
    final key = Key('action-${action.name}');
    void open() => openAction(context, rolls, rollId, action);
    final label = Text(actionLabel(text, action));
    // Discard is offered on most rolls, and is not the usual next step.
    return action == RollAction.discard
        ? OutlinedButton(key: key, onPressed: open, child: label)
        : FilledButton(key: key, onPressed: open, child: label);
  }

  List<Widget> _sections(
    BuildContext context,
    AppLocalizations text,
    FilmRoll roll,
  ) {
    final locale = Localizations.localeOf(context).languageCode;
    String? date(String? iso) => iso == null ? null : formatDate(iso, locale);
    String? money(Money? value) => value == null
        ? null
        : formatMoney(value.amount, value.currency, locale);
    String? named(String? name, bool archived) =>
        name == null || !archived ? name : '$name (${text.archived})';
    final loading = roll.loading;
    final frames = loading?.exposedFrames;
    final capacity = roll.exposureCapacity;
    // The web's “has reached Processing”; a push/pull of 0 is the default.
    final developing =
        roll.status == 'sentToLab' ||
        roll.status == 'developed' ||
        roll.pushPull != 0 ||
        developedBy(text, roll) != null ||
        [
          roll.submissionDate,
          roll.negativeCode,
          roll.processingNotes,
          roll.developedDate,
          roll.processingCost,
        ].any((value) => value != null);
    return [
      // Not in the app bar, which cuts a long title off.
      Semantics(
        header: true,
        child: Text(
          rollTitle(text, roll),
          style: Theme.of(context).textTheme.headlineSmall,
        ),
      ),
      Text(
        shortIdLabel(text, roll),
        style: Theme.of(context).textTheme.titleMedium,
      ),
      const SizedBox(height: Space.sm),
      RollBadges(
        roll: roll,
        today: rolls.today,
        pending: rolls.pendingRolls.contains(roll.id),
        attention: rolls.attention.any(
          (change) => change.rollIds.contains(roll.id),
        ),
      ),
      // A developed roll is finished: its Discard waits at the end, quietly.
      for (final action in actionsFor(roll.status))
        if (roll.status != 'developed' || action != RollAction.discard)
          Padding(
            padding: const EdgeInsets.only(top: Space.md),
            child: _actionButton(context, text, roll.id, action),
          ),
      _Section(
        links: {
          'filmStock': () =>
              StockLink.of(context).open(context, roll.filmStockId),
        },
        text.roll,
        [
          ('filmStock', text.filmStock, '${roll.stockBrand} ${roll.stockName}'),
          ('exposureCapacity', text.exposureCapacity, capacity?.toString()),
          ('shootingIso', text.shootingIso, roll.shootingIso?.toString()),
          (
            'process',
            text.developmentProcess,
            roll.process == null
                ? null
                : text.processName(selectKey(roll.process!)),
          ),
        ],
      ),
      if (developing)
        _Section(key: const Key('section-development'), text.development, [
          ('developmentBy', text.developmentBy, developedBy(text, roll)),
          ('submissionDate', text.submissionDate, date(roll.submissionDate)),
          ('pushPull', text.pushPull, '${roll.pushPull}'),
          ('negativeCode', text.negativeCode, roll.negativeCode),
          ('processingNotes', text.processingNotes, roll.processingNotes),
          ('developedDate', text.developedDate, date(roll.developedDate)),
          ('processingCost', text.processingCost, money(roll.processingCost)),
        ]),
      for (final scan in roll.scans)
        _Section(text.scan, [
          ('method', text.method, text.scanMethod(scan.method)),
          (
            'provider',
            text.provider,
            scan.selfScanned
                ? text.selfScanned
                : named(scan.labName, scan.labArchived),
          ),
          (
            'scanner',
            text.scanner,
            named(scan.scannerName, scan.scannerArchived),
          ),
          ('scanDate', text.date, date(scan.scanDate)),
          ('scanCost', text.cost, money(scan.cost)),
          ('scanNotes', text.notes, scan.notes),
        ]),
      _Section(text.purchase, [
        ('dateReceived', text.dateReceived, date(roll.receivedDate)),
        ('source', text.source, roll.source),
        ('price', text.price, money(roll.purchasePrice)),
        ('expiry', text.expiry, roll.expiryLabel),
        // shortcut: the web's notes are Markdown, shown here as written; render
        // them when people format notes.
        ('notes', text.notes, roll.notes),
      ]),
      if (loading != null)
        _Section(text.loading, [
          ('camera', text.camera, loading.cameraTitle),
          ('cameraMount', text.cameraMount, loading.cameraMountName),
          (
            'lenses',
            text.lenses,
            loading.lenses.isEmpty
                ? null
                : loading.lenses.map((lens) => lens.title).join('\n'),
          ),
          (
            'lensMounts',
            text.lensMounts,
            switch ({
              ...loading.lenses.map((lens) => lens.mountName).nonNulls,
            }) {
              final mounts when mounts.isNotEmpty => mounts.join(', '),
              _ => null,
            },
          ),
          (
            'cameraFormat',
            text.cameraFormat,
            rollFormatOf(loading.cameraFormat) == '135'
                ? '135 (35 mm)'
                : text.formatName(selectKey(loading.cameraFormat)),
          ),
          ('loadedDate', text.loadedDate, date(loading.loadedDate)),
          ('unloadedDate', text.unloadedDate, date(loading.unloadedDate)),
          (
            'exposedFrames',
            text.exposedFrames,
            frames == null || capacity == null
                ? frames?.toString()
                : text.framesOf(frames, capacity),
          ),
          ('shootingNotes', text.shootingNotes, loading.shootingNotes),
        ]),
      if (roll.status == 'developed')
        Padding(
          padding: const EdgeInsets.only(top: Space.lg),
          child: TextButton(
            key: Key('action-${RollAction.discard.name}'),
            style: TextButton.styleFrom(
              foregroundColor: Theme.of(context).colorScheme.onSurfaceVariant,
            ),
            onPressed: () =>
                openAction(context, rolls, roll.id, RollAction.discard),
            child: Text(text.discardRoll),
          ),
        ),
    ];
  }
}

/// Label and value pairs. A value that was not recorded has no row, and a
/// section with none has no card.
class _Section extends StatelessWidget {
  const _Section(this.title, this.fields, {super.key, this.links = const {}});

  final String title;
  final List<(String, String, String?)> fields;

  /// The fields, by name, whose row opens something.
  final Map<String, VoidCallback> links;

  @override
  Widget build(BuildContext context) {
    if (fields.every((field) => field.$3 == null)) {
      return const SizedBox.shrink();
    }
    return Padding(
      padding: const EdgeInsets.only(top: Space.lg),
      child: Section(
        title: title,
        divided: true,
        children: [
          for (final (name, label, value) in fields)
            if (value != null)
              FieldRow(
                key: Key('field-$name'),
                label: label,
                onTap: links[name],
                stacked: links[name] == null && FieldRow.isLong(value),
                child: Text(value),
              ),
        ],
      ),
    );
  }
}
