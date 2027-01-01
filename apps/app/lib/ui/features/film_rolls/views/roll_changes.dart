import 'package:material_ui/material_ui.dart';

import 'package:rollbound/domain/models/film_roll.dart';
import 'package:rollbound/domain/models/roll_action.dart';
import 'package:rollbound/ui/core/design/buttons.dart';
import 'package:rollbound/ui/core/design/field_row.dart';
import 'package:rollbound/ui/core/design/section.dart';
import 'package:rollbound/ui/core/design/tokens.dart';
import 'package:rollbound/ui/core/format.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';
import 'package:rollbound/ui/features/film_rolls/view_models/rolls_view_model.dart';
import 'package:rollbound/ui/features/film_rolls/views/roll_widgets.dart';

/// The changes of a roll that need attention: why, what was entered, and
/// Discard, which waits for the roll to be read from the server.
class RollChanges extends StatefulWidget {
  const RollChanges({super.key, required this.rolls, required this.rollId});

  final RollsViewModel rolls;
  final String rollId;

  @override
  State<RollChanges> createState() => _RollChangesState();
}

class _RollChangesState extends State<RollChanges> {
  /// Whether a read was asked since this opened, and has ended.
  bool _asked = false;

  @override
  void initState() {
    super.initState();
    widget.rolls.load().then((_) {
      if (mounted) setState(() => _asked = true);
    });
  }

  Future<void> _discard(KeptChange change) async {
    final text = AppLocalizations.of(context);
    final messenger = ScaffoldMessenger.of(context);
    final navigator = Navigator.of(context);
    // Kept: this leaves the screen with the last change of the roll.
    final RollChanges(:rolls, :rollId) = widget;
    final confirmed = await _confirmRemoval(
      context,
      keySuffix: 'discard-change',
      title: text.discardChangeTitle,
      confirmLabel: text.discardChange,
      body: [
        text.discardChangeBody,
        if (change.problem
            case ActionProblem.unconfirmed || ActionProblem.badAnswer)
          text.discardUncertain,
      ],
      rolls: rolls,
      later: rolls.heldByRemoval(change.id),
    );
    if (confirmed != true) return;
    if (!await rolls.discardChange(change.id)) {
      messenger.showSnackBar(SnackBar(content: Text(text.discardFailed)));
    } else if ((change.neverAdded ||
            change.added != null && rolls.roll(rollId) == null) &&
        !rolls.attention.any((held) => held.rollIds.contains(rollId))) {
      // Nothing is left to show of a roll that the server does not have.
      navigator.pop();
    }
  }

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    final attention = widget.rolls.attention;
    final changes = [
      for (final change in attention)
        if (change.rollIds.contains(widget.rollId)) change,
    ];
    final reviewed = _asked && widget.rolls.rollsCurrent;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (final change in changes)
          Padding(
            key: ValueKey(change.id),
            padding: const EdgeInsets.only(bottom: Space.lg),
            child: Section(
              title: _title(text, text.needsAttention, change),
              divided: true,
              children: [
                Padding(
                  padding: _padding,
                  child: Text(
                    attentionReason(text, change),
                    key: Key('reason-${change.problem!.name}'),
                  ),
                ),
                ..._entryRows(
                  context,
                  change,
                  widget.rolls.roll(widget.rollId),
                ),
                Padding(
                  padding: _padding,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    spacing: Space.sm,
                    children: [
                      if (!reviewed && !widget.rolls.fetching)
                        Text(text.discardNeedsConnection),
                      OutlinedButton(
                        key: const Key('discard-change'),
                        onPressed: reviewed ? () => _discard(change) : null,
                        child: Text(text.discardChange),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
      ],
    );
  }
}

/// The changes of a roll that are still to be sent and never were tried, each
/// with what was entered and Undo.
class UnsentChanges extends StatelessWidget {
  const UnsentChanges({super.key, required this.rolls, required this.rollId});

  final RollsViewModel rolls;
  final String rollId;

  Future<void> _undo(BuildContext context, KeptChange change) async {
    final text = AppLocalizations.of(context);
    final messenger = ScaffoldMessenger.of(context);
    final navigator = Navigator.of(context);
    final confirmed = await _confirmRemoval(
      context,
      keySuffix: 'undo-change',
      title: text.undoChangeTitle,
      confirmLabel: text.undoChange,
      body: [text.undoChangeBody],
      rolls: rolls,
      later: rolls.heldByRemoval(change.id),
    );
    if (confirmed != true) return;
    final result = await rolls.undoChange(change.id);
    if (result != UndoResult.done) {
      // Not behind the message of the save, which may still show.
      messenger.clearSnackBars();
      messenger.showSnackBar(
        SnackBar(
          content: Text(
            key: Key('undo-${result.name}'),
            result == UndoResult.attempted
                ? text.undoAttempted
                : text.undoFailed,
          ),
        ),
      );
      return;
    }
    // Nothing is left to show of a roll whose add was undone.
    if (rolls.roll(rollId) == null &&
        !rolls.attention.any((held) => held.rollIds.contains(rollId))) {
      navigator.pop();
    }
  }

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (final change in rolls.undoable)
          if (change.rollIds.contains(rollId))
            Padding(
              key: ValueKey(change.id),
              padding: const EdgeInsets.only(bottom: Space.lg),
              child: Section(
                title: _title(text, text.notSent, change),
                divided: true,
                children: [
                  ..._entryRows(
                    context,
                    change,
                    rolls.rollBefore(change.id, rollId),
                  ),
                  Padding(
                    padding: _padding,
                    child: OutlinedButton(
                      key: const Key('undo-change'),
                      onPressed: () => _undo(context, change),
                      child: Text(text.undoChange),
                    ),
                  ),
                ],
              ),
            ),
      ],
    );
  }
}

const _padding = EdgeInsets.symmetric(horizontal: Space.lg, vertical: Space.md);

String _title(AppLocalizations text, String state, KeptChange change) =>
    switch (change.action) {
      final action? => '$state: ${actionLabel(text, action)}',
      null when change.added != null => '$state: ${text.addRolls}',
      null => state,
    };

/// Asks before a change is removed, showing the [later] ones that are then held,
/// each with its roll and what was entered. [keySuffix] ends the keys of the two
/// buttons.
Future<bool?> _confirmRemoval(
  BuildContext context, {
  required String keySuffix,
  required String title,
  required String confirmLabel,
  required List<String> body,
  required RollsViewModel rolls,
  required List<KeptChange> later,
}) {
  final text = AppLocalizations.of(context);
  // As they are now, before anything is removed.
  final shown = [
    for (final held in later)
      (held, rolls.rollBefore(held.id, held.rollIds.first)),
  ];
  return showDialog<bool>(
    context: context,
    builder: (context) => AlertDialog(
      scrollable: true,
      title: Text(title),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: Space.sm,
        children: [
          for (final line in body) Text(line),
          if (later.isNotEmpty) Text(text.laterHeld),
          for (final (held, roll) in shown)
            if (held.action case final action?)
              // Rolls of one add can have the same action.
              KeyedSubtree(
                key: ValueKey(held.id),
                child: Column(
                  key: Key('dependent-${action.name}'),
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const Divider(),
                    Text(
                      changeTitle(text, rolls, held, roll),
                      key: Key('held-roll-${held.rollIds.first}'),
                      style: Theme.of(context).textTheme.titleSmall,
                    ),
                    Text(actionLabel(text, action)),
                    ..._entryRows(context, held, roll),
                  ],
                ),
              ),
        ],
      ),
      actions: [
        TextButton(
          key: Key('cancel-$keySuffix'),
          onPressed: () => Navigator.of(context).pop(false),
          child: Text(MaterialLocalizations.of(context).cancelButtonLabel),
        ),
        FilledButton(
          key: Key('confirm-$keySuffix'),
          style: destructiveButtonStyle(context),
          onPressed: () => Navigator.of(context).pop(true),
          child: Text(confirmLabel),
        ),
      ],
    ),
  );
}

/// Whether the server refused the entry, or a part of it.
bool _refused(KeptChange change, String name) =>
    change.fields.any((field) => field == name || field.startsWith('$name.'));

/// What was entered: the request field, its label and value.
List<(String, String, String?)> _entries(
  KeptChange change,
  FilmRoll? roll,
  AppLocalizations text,
  String locale,
) {
  String? day(String? date) => date == null ? null : formatDate(date, locale);
  String? money(Money? cost) =>
      cost == null ? null : formatMoney(cost.amount, cost.currency, locale);
  String? process(String? code) =>
      code == null ? null : text.processName(selectKey(code));
  if (change.added case final added?) {
    return [
      ('filmStockId', text.filmStock, change.titles[added.filmStockId]),
      ('format', text.format, formatLabel(text, added.format)),
      ('ids', text.quantity, '${added.ids.length}'),
      (
        'exposureCapacity',
        text.exposureCapacity,
        added.exposureCapacity?.toString(),
      ),
      ('expiryYear', text.expiryYear, added.expiryYear?.toString()),
      ('expiryMonth', text.expiryMonth, added.expiryMonth?.toString()),
      ('source', text.source, added.source),
      ('purchasePrice', text.price, money(added.purchasePrice)),
    ];
  }
  // An empty entry where the roll has a value is an edit too.
  String? orCleared(String? entered, Object? recorded) =>
      entered ?? (recorded == null ? null : text.cleared);
  return switch (change.input) {
    final LoadInput input => [
      ('cameraId', text.camera, change.titles[input.cameraId]),
      (
        'lensIds',
        text.lenses,
        input.lensIds.isEmpty
            ? null
            : input.lensIds.map((id) => change.titles[id]).nonNulls.join(', '),
      ),
      ('loadedDate', text.loadedDate, day(input.loadedDate)),
      ('shootingIso', text.shootingIso, input.shootingIso?.toString()),
    ],
    final UnloadInput input => [
      ('unloadedDate', text.unloadedDate, day(input.unloadedDate)),
      ('exposedFrames', text.exposedFrames, input.exposedFrames?.toString()),
      ('shootingNotes', text.shootingNotes, input.shootingNotes),
    ],
    final DevelopmentInput input => [
      (
        'selfDeveloped',
        text.developmentBy,
        input.selfDeveloped
            ? text.selfDeveloped
            : roll?.selfDeveloped == true && input.developmentLabId == null
            ? text.cleared
            : null,
      ),
      (
        'developmentLabId',
        text.lab,
        input.developmentLabId == null
            ? orCleared(null, roll?.developmentLabId)
            : change.titles[input.developmentLabId],
      ),
      (
        'submissionDate',
        text.submissionDate,
        orCleared(day(input.submissionDate), roll?.submissionDate),
      ),
      (
        'process',
        text.developmentProcess,
        orCleared(process(input.process), roll?.process),
      ),
      (
        'pushPull',
        text.pushPull,
        input.pushPull == 0 && (roll?.pushPull ?? 0) == 0
            ? null
            : '${input.pushPull}',
      ),
      (
        'negativeCode',
        text.negativeCode,
        orCleared(input.negativeCode, roll?.negativeCode),
      ),
      (
        'processingNotes',
        text.processingNotes,
        orCleared(input.processingNotes, roll?.processingNotes),
      ),
      (
        'developedDate',
        text.developedDate,
        orCleared(day(input.developedDate), roll?.developedDate),
      ),
      (
        'processingCost',
        text.processingCost,
        orCleared(money(input.processingCost), roll?.processingCost),
      ),
    ],
    final ScanInput input => [
      ('method', text.method, text.scanMethod(input.method)),
      (
        'selfScanned',
        text.scannedBy,
        input.selfScanned ? text.selfScanned : null,
      ),
      ('labId', text.lab, change.titles[input.labId]),
      ('scannerId', text.scannerModel, change.titles[input.scannerId]),
      ('scanDate', text.date, day(input.scanDate)),
      ('cost', text.cost, money(input.cost)),
      ('notes', text.notes, input.notes),
    ],
    final DiscardInput input => [
      ('reason', text.discardReason, input.reason),
      ('unloadedDate', text.unloadedDate, day(input.unloadedDate)),
    ],
    ReturnToStockInput() || null => const [],
  };
}

/// A row for each entry of the change.
List<Widget> _entryRows(
  BuildContext context,
  KeptChange change,
  FilmRoll? roll,
) {
  final text = AppLocalizations.of(context);
  final locale = Localizations.localeOf(context).languageCode;
  return [
    for (final (name, label, value) in _entries(change, roll, text, locale))
      // A refused entry is named, even one left empty.
      if (value != null || _refused(change, name))
        FieldRow(
          key: Key('entered-$name'),
          label: label,
          stacked: FieldRow.isLong(value ?? ''),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(value ?? text.notRecorded),
              if (_refused(change, name))
                Text(
                  text.invalidValue,
                  key: Key('refused-$name'),
                  style: TextStyle(color: Theme.of(context).colorScheme.error),
                ),
            ],
          ),
        ),
  ];
}
