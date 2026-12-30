import 'package:material_ui/material_ui.dart';

import 'package:rollbound/domain/models/roll_action.dart';
import 'package:rollbound/ui/core/format.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';
import 'package:rollbound/ui/features/film_rolls/view_models/rolls_view_model.dart';
import 'package:rollbound/ui/features/film_rolls/views/roll_widgets.dart';

/// The screen of one action: the roll, the fields and Save. It stays open, with
/// the entries, until the action is recorded.
class ActionForm extends StatefulWidget {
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
  });

  final RollsViewModel rolls;
  final String rollId;
  final RollAction action;
  final String title, saveLabel, savedMessage;

  /// Read only after the fields are found valid.
  final ActionInput Function() input;

  /// [errorFor] is the message for a request field that the server refused. It
  /// is only shown: it must not keep Save from sending the field again.
  final List<Widget> Function(
    BuildContext context,
    String? Function(String field) errorFor,
  )
  fields;

  @override
  State<ActionForm> createState() => _ActionFormState();
}

class _ActionFormState extends State<ActionForm> {
  final _form = GlobalKey<FormState>();
  bool _saving = false;
  ActionFailure? _failure;

  /// What Save last sent, to check while its result is unknown.
  ({int version, ActionInput input})? _sent;

  Future<void> _save() async {
    if (!_form.currentState!.validate()) return;
    final input = widget.input();
    _sent = (version: widget.rolls.roll(widget.rollId)!.version, input: input);
    await _run(() => widget.rolls.act(widget.rollId, input));
  }

  Future<void> _check() => _run(
    () => widget.rolls.check(widget.rollId, _sent!.version, _sent!.input),
  );

  Future<void> _run(Future<ActionFailure?> Function() request) async {
    setState(() {
      _saving = true;
      _failure = null;
    });
    final navigator = Navigator.of(context);
    final messenger = ScaffoldMessenger.of(context);
    final failure = await request();
    // The session may have ended, which closes this screen.
    if (!mounted) return;
    if (failure == null) {
      navigator.pop();
      messenger.showSnackBar(SnackBar(content: Text(widget.savedMessage)));
      return;
    }
    setState(() {
      _saving = false;
      _failure = failure;
    });
  }

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    final theme = Theme.of(context);
    return ListenableBuilder(
      listenable: widget.rolls,
      builder: (context, _) {
        final roll = widget.rolls.roll(widget.rollId);
        return Scaffold(
          appBar: AppBar(title: Text(widget.title)),
          body: SafeArea(
            // Not a lazy list: a field scrolled away must still be validated.
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(16),
              child: roll == null
                  ? Text(text.rollGone, key: const Key('roll-gone'))
                  : Form(
                      key: _form,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        spacing: 16,
                        children: [
                          Text(
                            '${rollTitle(text, roll)}\n${roll.shortId}',
                            style: theme.textTheme.titleMedium,
                          ),
                          // The version shown: it changes under a conflict.
                          RollBadges(roll: roll, today: widget.rolls.today),
                          ...widget.fields(
                            context,
                            (field) => _failure?.fields.contains(field) == true
                                ? text.invalidValue
                                : null,
                          ),
                          if (_failure case final failure?)
                            Semantics(
                              liveRegion: true,
                              child: Text(
                                switch (failure.problem) {
                                  ActionProblem.changed => text.rollChanged,
                                  ActionProblem.unconfirmed =>
                                    text.saveUncertain,
                                  ActionProblem.unchanged => text.saveFailed,
                                  ActionProblem.cameraInUse => text.cameraInUse,
                                  ActionProblem.notAllowed =>
                                    text.actionNotAllowed,
                                  ActionProblem.invalid => text.checkFields,
                                  ActionProblem.forbidden =>
                                    text.actionForbidden,
                                  ActionProblem.refused => text.actionRefused,
                                },
                                key: Key('failure-${failure.problem.name}'),
                                style: TextStyle(
                                  color: theme.colorScheme.error,
                                ),
                              ),
                            ),
                          if (_failure?.problem == ActionProblem.unconfirmed)
                            OutlinedButton(
                              key: const Key('check'),
                              onPressed: _check,
                              child: Text(text.checkSave),
                            ),
                          FilledButton(
                            key: const Key('save'),
                            onPressed:
                                _saving ||
                                    _failure?.problem ==
                                        ActionProblem.unconfirmed ||
                                    !actionsFor(roll.status)
                                        .contains(widget.action)
                                ? null
                                : _save,
                            child: _saving
                                ? const SizedBox.square(
                                    dimension: 20,
                                    child: CircularProgressIndicator(
                                      strokeWidth: 2,
                                    ),
                                  )
                                : Text(widget.saveLabel),
                          ),
                        ],
                      ),
                    ),
            ),
          ),
        );
      },
    );
  }
}

/// An optional day up to today, chosen in the platform's calendar.
class DateField extends StatelessWidget {
  const DateField({
    super.key,
    required this.label,
    required this.value,
    required this.today,
    required this.onChanged,
    this.errorText,
  });

  final String label;

  /// "yyyy-mm-dd", or null when not recorded.
  final String? value;
  final DateTime today;
  final ValueChanged<String?> onChanged;
  final String? errorText;

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    final locale = Localizations.localeOf(context).languageCode;
    return InkWell(
      onTap: () async {
        final day = await showDatePicker(
          context: context,
          initialDate: value == null ? today : DateTime.parse(value!),
          firstDate: DateTime(1900),
          lastDate: today,
        );
        if (day != null) {
          onChanged(isoDate(day));
        }
      },
      child: InputDecorator(
        decoration: InputDecoration(
          labelText: label,
          errorText: errorText,
          suffixIcon: value == null
              ? const Icon(Icons.calendar_today_outlined)
              : IconButton(
                  tooltip: text.clearDate,
                  icon: const Icon(Icons.close),
                  onPressed: () => onChanged(null),
                ),
        ),
        isEmpty: value == null,
        child: value == null ? null : Text(formatDate(value!, locale)),
      ),
    );
  }
}

/// An optional whole number from [min] to [max].
class NumberField extends StatelessWidget {
  const NumberField({
    super.key,
    required this.controller,
    required this.label,
    required this.min,
    required this.max,
    this.errorText,
  });

  final TextEditingController controller;
  final String label;
  final int min, max;
  final String? errorText;

  @override
  Widget build(BuildContext context) => TextFormField(
    controller: controller,
    keyboardType: TextInputType.number,
    decoration: InputDecoration(labelText: label, errorText: errorText),
    validator: (value) {
      if (value!.trim().isEmpty) return null;
      final number = int.tryParse(value.trim());
      return number == null || number < min || number > max
          ? AppLocalizations.of(context).numberBetween(min, max)
          : null;
    },
  );
}

/// Trimmed as the server stores it, so a retry can recognize it.
String? trimmedOrNull(TextEditingController field) =>
    field.text.trim().isEmpty ? null : field.text.trim();

/// Optional notes, up to 1,000 characters.
class NotesField extends StatelessWidget {
  const NotesField({
    super.key,
    required this.controller,
    required this.label,
    this.errorText,
  });

  final TextEditingController controller;
  final String label;
  final String? errorText;

  @override
  Widget build(BuildContext context) => TextFormField(
    controller: controller,
    maxLength: 1000,
    minLines: 3,
    maxLines: null,
    textCapitalization: TextCapitalization.sentences,
    decoration: InputDecoration(labelText: label, errorText: errorText),
  );
}

/// In place of choices that are being read, or could not be.
class ChoicesUnread extends StatelessWidget {
  const ChoicesUnread({
    super.key,
    required this.fetching,
    required this.message,
    required this.onRetry,
  });

  final bool fetching;
  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) => fetching
      ? const Center(child: CircularProgressIndicator())
      : Column(
          children: [
            Text(message),
            TextButton(
              key: const Key('retry'),
              onPressed: onRetry,
              child: Text(AppLocalizations.of(context).retry),
            ),
          ],
        );
}
