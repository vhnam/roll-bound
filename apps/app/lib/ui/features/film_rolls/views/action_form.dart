import 'package:material_ui/material_ui.dart';

import 'package:rollbound/domain/models/roll_action.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';
import 'package:rollbound/ui/features/film_rolls/view_models/rolls_view_model.dart';
import 'package:rollbound/ui/features/film_rolls/views/roll_widgets.dart';
import 'package:rollbound/ui/features/film_rolls/views/save_form.dart';

/// The screen of one action on a roll.
class ActionForm extends StatelessWidget {
  const ActionForm({
    super.key,
    required this.rolls,
    required this.rollId,
    required this.action,
    required this.title,
    required this.saveLabel,
    required this.savedMessage,
    required this.input,
    required this.fields,
    this.choicesReadAt,
  });

  final RollsViewModel rolls;
  final String rollId;
  final RollAction action;
  final String title, saveLabel, savedMessage;

  /// When the lists the fields choose from were read, as far as they are the
  /// phone's copy. The cameras count with the rolls.
  final List<DateTime?> Function()? choicesReadAt;

  /// Read only after the fields are found valid.
  final ActionInput Function() input;

  /// As [SaveForm.fields].
  final List<Widget> Function(
    BuildContext context,
    String? Function(String field) errorFor,
  )
  fields;

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    return SaveForm(
      rolls: rolls,
      title: title,
      saveLabel: saveLabel,
      savedAt: () => oldest([rolls.savedCopyReadAt, ...?choicesReadAt?.call()]),
      unavailable: () => rolls.roll(rollId) == null ? text.rollGone : null,
      canSave: () => actionsFor(rolls.roll(rollId)!.status).contains(action),
      request: () {
        final entries = input();
        final version = rolls.roll(rollId)!.version;
        return (
          send: () => rolls.act(rollId, entries),
          check: () => rolls.check(rollId, version, entries),
        );
      },
      onSaved: (context) {
        final messenger = ScaffoldMessenger.of(context);
        Navigator.of(context).pop();
        messenger.showSnackBar(
          SnackBar(
            content: Text(switch (switch (action) {
              // Those that the queue records.
              RollAction.load || RollAction.unload => rolls.changeStopped,
              _ => null,
            }) {
              null => rolls.unsent(rollId) ? text.savedOnPhone : savedMessage,
              ActionProblem.earlierPending => text.changeHeld,
              ActionProblem.unconfirmed => text.changeNotConfirmed,
              _ => text.changeWasRefused,
            }),
          ),
        );
      },
      fields: (context, errorFor) {
        final roll = rolls.roll(rollId)!;
        return [
          Text(
            '${rollTitle(text, roll)}\n${roll.shortId}',
            style: Theme.of(context).textTheme.titleMedium,
          ),
          // The version shown: it changes under a conflict.
          RollBadges(
            roll: roll,
            today: rolls.today,
            pending: rolls.pendingRolls.contains(rollId),
            attention: rolls.attention.any((change) => change.rollId == rollId),
          ),
          ...fields(context, errorFor),
        ];
      },
    );
  }
}
