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

  Future<void> _discard(
    AttentionChange change,
    List<AttentionChange> later,
  ) async {
    final text = AppLocalizations.of(context);
    final messenger = ScaffoldMessenger.of(context);
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        scrollable: true,
        title: Text(text.discardChangeTitle),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: Space.sm,
          children: [
            Text(text.discardChangeBody),
            if (change.problem == ActionProblem.unconfirmed)
              Text(text.discardUncertain),
            if (later.isNotEmpty) Text(text.laterHeld),
            for (final held in later)
              if (held.action case final action?)
                // Rolls of one add can have the same action.
                KeyedSubtree(
                  key: ValueKey(held.id),
                  child: Text(
                    actionLabel(text, action),
                    key: Key('dependent-${action.name}'),
                  ),
                ),
          ],
        ),
        actions: [
          TextButton(
            key: const Key('cancel-discard-change'),
            onPressed: () => Navigator.of(context).pop(false),
            child: Text(MaterialLocalizations.of(context).cancelButtonLabel),
          ),
          FilledButton(
            key: const Key('confirm-discard-change'),
            style: destructiveButtonStyle(context),
            onPressed: () => Navigator.of(context).pop(true),
            child: Text(text.discardChange),
          ),
        ],
      ),
    );
    if (confirmed != true) return;
    if (await widget.rolls.discardChange(change.id)) return;
    messenger.showSnackBar(SnackBar(content: Text(text.discardFailed)));
  }

  /// Whether the server refused the entry, or a part of it.
  bool _refused(AttentionChange change, String name) =>
      change.fields.any((field) => field == name || field.startsWith('$name.'));

  /// What was entered: the request field, its label and value.
  List<(String, String, String?)> _entries(
    AttentionChange change,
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
    final roll = widget.rolls.roll(widget.rollId);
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
              : input.lensIds
                    .map((id) => change.titles[id])
                    .nonNulls
                    .join(', '),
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

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    final locale = Localizations.localeOf(context).languageCode;
    final attention = widget.rolls.attention;
    final changes = [
      for (final change in attention)
        if (change.rollIds.contains(widget.rollId)) change,
    ];
    final reviewed = _asked && widget.rolls.rollsCurrent;
    const padding = EdgeInsets.symmetric(
      horizontal: Space.lg,
      vertical: Space.md,
    );
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (final change in changes)
          Padding(
            key: ValueKey(change.id),
            padding: const EdgeInsets.only(bottom: Space.lg),
            child: Section(
              title: switch (change.action) {
                final action? =>
                  '${text.needsAttention}: ${actionLabel(text, action)}',
                null when change.added != null =>
                  '${text.needsAttention}: ${text.addRolls}',
                null => text.needsAttention,
              },
              divided: true,
              children: [
                Padding(
                  padding: padding,
                  child: Text(
                    change.added != null &&
                            change.problem == ActionProblem.unconfirmed
                        ? text.addUncertain
                        : attentionReason(text, change.problem),
                    key: Key('reason-${change.problem.name}'),
                  ),
                ),
                for (final (name, label, value) in _entries(
                  change,
                  text,
                  locale,
                ))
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
                              style: TextStyle(
                                color: Theme.of(context).colorScheme.error,
                              ),
                            ),
                        ],
                      ),
                    ),
                Padding(
                  padding: padding,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    spacing: Space.sm,
                    children: [
                      if (!reviewed && !widget.rolls.fetching)
                        Text(text.discardNeedsConnection),
                      OutlinedButton(
                        key: const Key('discard-change'),
                        onPressed: reviewed
                            ? () => _discard(
                                change,
                                // On the other rolls of an add too.
                                [
                                  for (final later in attention.skip(
                                    attention.indexOf(change) + 1,
                                  ))
                                    if (later.rollIds.any(
                                      change.rollIds.contains,
                                    ))
                                      later,
                                ],
                              )
                            : null,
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
