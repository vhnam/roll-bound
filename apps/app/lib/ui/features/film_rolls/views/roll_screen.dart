import 'package:material_ui/material_ui.dart';

import 'package:rollbound/domain/models/camera.dart';
import 'package:rollbound/domain/models/film_roll.dart';
import 'package:rollbound/domain/models/roll_action.dart';
import 'package:rollbound/ui/features/film_rolls/views/action_screens.dart';
import 'package:rollbound/ui/features/film_rolls/view_models/rolls_view_model.dart';
import 'package:rollbound/ui/features/film_rolls/views/roll_widgets.dart';
import 'package:rollbound/ui/core/format.dart';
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
          body: SafeArea(
            child: RollsRefresh(
              rolls: rolls,
              child: SingleChildScrollView(
                key: const Key('roll-details'),
                physics: const AlwaysScrollableScrollPhysics(),
                padding: const EdgeInsets.all(16),
                child: roll == null
                    ? Text(text.rollGone, key: const Key('roll-gone'))
                    : Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: _sections(context, text, roll),
                      ),
              ),
            ),
          ),
        );
      },
    );
  }

  Widget _actionButton(
    BuildContext context,
    AppLocalizations text,
    String rollId,
    RollAction action,
  ) {
    final key = Key('action-${action.name}');
    void open() => openAction(context, rolls, rollId, action);
    final label = Text(switch (action) {
      RollAction.load => text.loadRoll,
      RollAction.unload => text.unloadRoll,
      RollAction.sendToLab => text.sendToLab,
      RollAction.markDeveloped => text.markDeveloped,
      RollAction.discard => text.discardRoll,
      RollAction.returnToStock => text.returnToStock,
    });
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
      Text(roll.shortId, style: Theme.of(context).textTheme.titleMedium),
      const SizedBox(height: 8),
      RollBadges(roll: roll, today: rolls.today),
      for (final action in actionsFor(roll.status))
        Padding(
          padding: const EdgeInsets.only(top: 12),
          child: _actionButton(context, text, roll.id, action),
        ),
      _Section(text.roll, [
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
      ]),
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
    ];
  }
}

/// Label and value pairs; a missing value says so.
class _Section extends StatelessWidget {
  const _Section(this.title, this.fields, {super.key});

  final String title;
  final List<(String, String, String?)> fields;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final quiet = theme.textTheme.bodySmall!.copyWith(
      color: theme.colorScheme.onSurfaceVariant,
    );
    return Padding(
      padding: const EdgeInsets.only(top: 16),
      child: Card(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Semantics(
                header: true,
                child: Text(title, style: theme.textTheme.titleMedium),
              ),
              for (final (name, label, value) in fields)
                MergeSemantics(
                  key: Key('field-$name'),
                  child: Padding(
                    padding: const EdgeInsets.only(top: 12),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(label, style: quiet),
                        value == null
                            ? Text(
                                AppLocalizations.of(context).notRecorded,
                                key: const Key('missing'),
                                style: quiet,
                              )
                            : Text(value),
                      ],
                    ),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}
