import 'package:material_ui/material_ui.dart';

import 'package:rollbound/domain/models/lens.dart';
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
                Text(
                  actionLabel(text, action),
                  key: Key('dependent-${action.name}'),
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

  /// What was entered: the request field, its label and value.
  List<(String, String, String?)> _entries(
    ActionInput? input,
    AppLocalizations text,
    String locale,
  ) {
    String? day(String? date) => date == null ? null : formatDate(date, locale);
    return switch (input) {
      LoadInput() => [
        (
          'cameraId',
          text.camera,
          widget.rolls.cameras
              ?.where((camera) => camera.id == input.cameraId)
              .firstOrNull
              ?.title,
        ),
        (
          'lensIds',
          text.lenses,
          input.lensIds.isEmpty
              ? null
              : [
                  for (final lens in widget.rolls.lenses ?? const <Lens>[])
                    if (input.lensIds.contains(lens.id)) lens.title,
                ].join(', '),
        ),
        ('loadedDate', text.loadedDate, day(input.loadedDate)),
        ('shootingIso', text.shootingIso, input.shootingIso?.toString()),
      ],
      UnloadInput() => [
        ('unloadedDate', text.unloadedDate, day(input.unloadedDate)),
        ('exposedFrames', text.exposedFrames, input.exposedFrames?.toString()),
        ('shootingNotes', text.shootingNotes, input.shootingNotes),
      ],
      _ => const [],
    };
  }

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    final locale = Localizations.localeOf(context).languageCode;
    final changes = [
      for (final change in widget.rolls.attention)
        if (change.rollId == widget.rollId) change,
    ];
    final reviewed = _asked && widget.rolls.rollsCurrent;
    const padding = EdgeInsets.symmetric(
      horizontal: Space.lg,
      vertical: Space.md,
    );
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (final (index, change) in changes.indexed)
          Padding(
            key: ValueKey(change.id),
            padding: const EdgeInsets.only(bottom: Space.lg),
            child: Section(
              title: switch (change.action) {
                final action? =>
                  '${text.needsAttention}: ${actionLabel(text, action)}',
                null => text.needsAttention,
              },
              divided: true,
              children: [
                Padding(
                  padding: padding,
                  child: Text(
                    attentionReason(text, change.problem),
                    key: Key('reason-${change.problem.name}'),
                  ),
                ),
                for (final (name, label, value) in _entries(
                  change.input,
                  text,
                  locale,
                ))
                  // A refused entry is named, even one left empty.
                  if (value != null || change.fields.contains(name))
                    FieldRow(
                      key: Key('entered-$name'),
                      label: label,
                      stacked: FieldRow.isLong(value ?? ''),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(value ?? text.notRecorded),
                          if (change.fields.contains(name))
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
                            ? () => _discard(change, changes.sublist(index + 1))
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
