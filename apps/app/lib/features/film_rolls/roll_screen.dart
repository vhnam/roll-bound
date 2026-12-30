import 'package:material_ui/material_ui.dart';

import 'package:rollbound/features/film_rolls/film_roll.dart';
import 'package:rollbound/features/film_rolls/film_rolls.dart';
import 'package:rollbound/features/film_rolls/roll_widgets.dart';
import 'package:rollbound/shared/format/format.dart';
import 'package:rollbound/shared/l10n/app_localizations.dart';

/// Everything recorded about one roll, in the web's sections.
class RollScreen extends StatelessWidget {
  const RollScreen({
    super.key,
    required this.rolls,
    required this.id,
    required this.today,
  });

  final FilmRolls rolls;
  final String id;
  final DateTime today;

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    return ListenableBuilder(
      listenable: rolls,
      builder: (context, _) {
        final roll = rolls.all?.where((roll) => roll.id == id).firstOrNull;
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
      RollBadges(roll: roll, today: today),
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
            // A camera's “35mm” is a roll's “135”.
            loading.cameraFormat == '35mm'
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
