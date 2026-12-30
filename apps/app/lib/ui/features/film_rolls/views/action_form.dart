import 'package:material_ui/material_ui.dart';

import 'package:rollbound/domain/models/film_roll.dart';
import 'package:rollbound/domain/models/roll_action.dart';
import 'package:rollbound/ui/core/format.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';
import 'package:rollbound/ui/features/film_rolls/view_models/rolls_view_model.dart';
import 'package:rollbound/ui/features/film_rolls/views/roll_widgets.dart';

/// A screen that saves to the server: the fields and Save. It stays open, with
/// the entries, until the save is known to have succeeded.
class SaveForm extends StatefulWidget {
  const SaveForm({
    super.key,
    required this.rolls,
    required this.title,
    required this.saveLabel,
    required this.request,
    required this.onSaved,
    required this.fields,
    this.unavailable,
    this.canSave,
  });

  final RollsViewModel rolls;
  final String title, saveLabel;

  /// Read only after the fields are found valid: how to send the entries, and
  /// how to check, sending nothing, whether they were recorded.
  final ({
    Future<ActionFailure?> Function() send,
    Future<ActionFailure?> Function() check,
  })
  Function()
  request;
  final void Function(BuildContext context) onSaved;

  /// [errorFor] is the message for a request field that the server refused. It
  /// is only shown: it must not keep Save from sending the field again.
  final List<Widget> Function(
    BuildContext context,
    String? Function(String field) errorFor,
  )
  fields;

  /// Said in place of the whole form, when there is nothing left to save to.
  final String? Function()? unavailable;
  final bool Function()? canSave;

  @override
  State<SaveForm> createState() => _SaveFormState();
}

class _SaveFormState extends State<SaveForm> {
  final _form = GlobalKey<FormState>();
  bool _saving = false;
  ActionFailure? _failure;

  /// Checks what Save last sent, while its result is unknown.
  Future<ActionFailure?> Function()? _check;

  Future<void> _save() async {
    if (!_form.currentState!.validate()) return;
    final request = widget.request();
    _check = request.check;
    await _run(request.send);
  }

  Future<void> _run(Future<ActionFailure?> Function() request) async {
    setState(() {
      _saving = true;
      _failure = null;
    });
    final failure = await request();
    // The session may have ended, which closes this screen.
    if (!mounted) return;
    if (failure == null) return widget.onSaved(context);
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
        final unavailable = widget.unavailable?.call();
        final blocked = switch (_failure?.problem) {
          ActionProblem.unconfirmed || ActionProblem.alreadyAdded => true,
          _ => false,
        };
        return Scaffold(
          appBar: AppBar(title: Text(widget.title)),
          body: SafeArea(
            // Not a lazy list: a field scrolled away must still be validated.
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(16),
              child: unavailable != null
                  ? Text(unavailable, key: const Key('roll-gone'))
                  : Form(
                      key: _form,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        spacing: 16,
                        children: [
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
                                  ActionProblem.alreadyAdded =>
                                    text.alreadyAdded,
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
                              onPressed: () => _run(_check!),
                              child: Text(text.checkSave),
                            ),
                          FilledButton(
                            key: const Key('save'),
                            onPressed:
                                _saving ||
                                    blocked ||
                                    widget.canSave?.call() == false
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
  });

  final RollsViewModel rolls;
  final String rollId;
  final RollAction action;
  final String title, saveLabel, savedMessage;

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
        messenger.showSnackBar(SnackBar(content: Text(savedMessage)));
      },
      fields: (context, errorFor) {
        final roll = rolls.roll(rollId)!;
        return [
          Text(
            '${rollTitle(text, roll)}\n${roll.shortId}',
            style: Theme.of(context).textTheme.titleMedium,
          ),
          // The version shown: it changes under a conflict.
          RollBadges(roll: roll, today: rolls.today),
          ...fields(context, errorFor),
        ];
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

/// A whole number from [min] to [max], optional unless [required].
class NumberField extends StatelessWidget {
  const NumberField({
    super.key,
    required this.controller,
    required this.label,
    required this.min,
    required this.max,
    this.errorText,
    this.required = false,
  });

  final TextEditingController controller;
  final String label;
  final int min, max;
  final String? errorText;
  final bool required;

  @override
  Widget build(BuildContext context) => TextFormField(
    controller: controller,
    keyboardType: TextInputType.number,
    decoration: InputDecoration(labelText: label, errorText: errorText),
    validator: (value) {
      if (value!.trim().isEmpty && !required) return null;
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

/// An optional amount with its currency: both or neither. [name] is the request
/// field, and [bothMessage] says that one is missing.
class MoneyFields extends StatelessWidget {
  const MoneyFields({
    super.key,
    required this.name,
    required this.label,
    required this.bothMessage,
    required this.amountKey,
    required this.currencyKey,
    required this.amount,
    required this.currency,
    required this.errorFor,
  });

  final String name, label, bothMessage;
  final Key amountKey, currencyKey;
  final TextEditingController amount, currency;
  final String? Function(String field) errorFor;

  /// Null when no amount is entered.
  static Money? read(
    TextEditingController amount,
    TextEditingController currency,
  ) => switch (trimmedOrNull(amount)) {
    final value? => (
      amount: value,
      currency: currency.text.trim().toUpperCase(),
    ),
    null => null,
  };

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    String? both(TextEditingController other, String value) =>
        value.isEmpty && other.text.trim().isNotEmpty ? bothMessage : null;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 16,
      children: [
        TextFormField(
          key: amountKey,
          controller: amount,
          keyboardType: const TextInputType.numberWithOptions(decimal: true),
          decoration: InputDecoration(
            labelText: label,
            errorText: errorFor(name) ?? errorFor('$name.amount'),
            errorMaxLines: 3,
          ),
          validator: (value) {
            final entered = value!.trim();
            // A comma is not read as a decimal point: it may group thousands.
            return both(currency, entered) ??
                (entered.isEmpty || RegExp(r'^\d+(\.\d+)?$').hasMatch(entered)
                    ? null
                    : text.amountFormat);
          },
        ),
        TextFormField(
          key: currencyKey,
          controller: currency,
          textCapitalization: TextCapitalization.characters,
          decoration: InputDecoration(
            labelText: text.currency,
            hintText: text.currencyHint,
            errorText: errorFor('$name.currency'),
            errorMaxLines: 3,
          ),
          validator: (value) {
            final code = value!.trim();
            return both(amount, code) ??
                (code.isEmpty || RegExp(r'^[A-Za-z]{3}$').hasMatch(code)
                    ? null
                    : text.currencyFormat);
          },
        ),
      ],
    );
  }
}
