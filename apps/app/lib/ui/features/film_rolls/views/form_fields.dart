import 'package:material_ui/material_ui.dart';

import 'package:rollbound/ui/core/design/tokens.dart';
import 'package:rollbound/ui/core/design/labeled.dart';
import 'package:rollbound/domain/models/film_roll.dart';
import 'package:rollbound/domain/models/lab.dart';
import 'package:rollbound/ui/core/countries.dart';
import 'package:rollbound/ui/core/design/app_select.dart';
import 'package:rollbound/ui/features/film_rolls/view_models/rolls_view_model.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';

/// A whole number from [min] to [max], optional unless [required].
class NumberField extends StatelessWidget {
  const NumberField({
    super.key,
    required this.controller,
    required this.label,
    required this.placeholder,
    required this.min,
    required this.max,
    this.errorText,
    this.required = false,
  });

  final TextEditingController controller;
  final String label, placeholder;
  final int min, max;
  final String? errorText;
  final bool required;

  @override
  Widget build(BuildContext context) => Labeled(
    label: label,
    child: TextFormField(
      controller: controller,
      keyboardType: TextInputType.number,
      decoration: InputDecoration(hintText: placeholder, errorText: errorText),
      validator: (value) {
        if (value!.trim().isEmpty && !required) return null;
        final number = int.tryParse(value.trim());
        return number == null || number < min || number > max
            ? AppLocalizations.of(context).numberBetween(min, max)
            : null;
      },
    ),
  );
}

/// Trimmed as the server stores it, so a retry can recognize it.
String? trimmedOrNull(TextEditingController field) =>
    field.text.trim().isEmpty ? null : field.text.trim();

/// Notes, optional unless there is a [requiredMessage].
class NotesField extends StatelessWidget {
  const NotesField({
    super.key,
    required this.controller,
    required this.label,
    required this.placeholder,
    this.errorText,
    this.maxLength = 1000,
    this.requiredMessage,
    this.rule,
  });

  final TextEditingController controller;
  final String label, placeholder;
  final String? errorText, requiredMessage;

  /// What is wrong with a filled entry, asked when the form is validated.
  final String? Function(String entry)? rule;
  final int maxLength;

  @override
  Widget build(BuildContext context) => Labeled(
    label: label,
    child: TextFormField(
      controller: controller,
      validator: (value) =>
          value!.trim().isEmpty ? requiredMessage : rule?.call(value.trim()),
      maxLength: maxLength,
      minLines: 3,
      maxLines: null,
      textCapitalization: TextCapitalization.sentences,
      decoration: InputDecoration(
        hintText: placeholder,
        errorText: errorText,
        errorMaxLines: 3,
      ),
    ),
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
            Text(AppLocalizations.of(context).connectionNeeded),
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
    required this.placeholder,
    required this.bothMessage,
    required this.amountKey,
    required this.currencyKey,
    required this.amount,
    required this.currency,
    required this.errorFor,
  });

  final String name, label, placeholder, bothMessage;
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
      spacing: Space.lg,
      children: [
        Labeled(
          label: label,
          child: TextFormField(
            key: amountKey,
            controller: amount,
            keyboardType: const TextInputType.numberWithOptions(decimal: true),
            decoration: InputDecoration(
              hintText: placeholder,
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
        ),
        Labeled(
          label: text.currency,
          child: TextFormField(
            key: currencyKey,
            controller: currency,
            textCapitalization: TextCapitalization.characters,
            decoration: InputDecoration(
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
        ),
      ],
    );
  }
}

/// One choice of a select, with an optional second line.
DropdownMenuItem<T> choiceItem<T>(
  BuildContext context,
  String key,
  T value,
  String label, [
  String? detail,
]) {
  final name = Text(label, overflow: TextOverflow.ellipsis);
  return DropdownMenuItem(
    key: Key(key),
    value: value,
    child: detail == null || detail.isEmpty
        ? name
        : Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              name,
              Text(
                detail,
                overflow: TextOverflow.ellipsis,
                style: Theme.of(context).textTheme.bodySmall,
              ),
            ],
          ),
  );
}

/// The choice of a lab, or what stands in while the labs are not read.
/// [currentId] is the lab the roll already names, which stays offered.
class LabSelect extends StatelessWidget {
  const LabSelect({
    super.key,
    required this.rolls,
    required this.value,
    required this.onChanged,
    this.currentId,
    this.currentName,
    this.errorText,
  });

  final RollsViewModel rolls;
  final String? value, currentId, currentName, errorText;
  final ValueChanged<String?> onChanged;

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    final labs = rolls.labs;
    if (labs == null) {
      return FormField<String>(
        key: const Key('labs-unread'),
        validator: (_) => value == null ? text.chooseLab : null,
        builder: (field) => Column(
          children: [
            ChoicesUnread(
              fetching: rolls.fetchingLabs,
              message: text.labsFailed,
              onRetry: rolls.loadLabs,
            ),
            if (field.errorText case final message?)
              Text(
                message,
                style: TextStyle(color: Theme.of(context).colorScheme.error),
              ),
          ],
        ),
      );
    }
    final choices = labChoices(labs, currentId);
    final countries =
        countryNames[Localizations.localeOf(context).languageCode]!;
    final places = {
      for (final lab in choices)
        lab.id: [
          lab.city,
          countries[lab.country] ?? lab.country,
        ].nonNulls.join(', '),
    };
    String tagged(String name, List<String> tags) =>
        tags.isEmpty ? name : '$name (${tags.join(', ')})';
    final labels = {
      for (final lab in choices)
        lab.id: tagged(lab.name, [
          if (lab.personal) text.mine,
          if (lab.permanentlyClosed) text.permanentlyClosed,
          if (lab.archived) text.archived,
        ]),
    };
    // The list leaves out an archived public lab; the roll keeps it.
    if (currentId case final id? when !labels.containsKey(id)) {
      labels[id] = tagged(currentName ?? '', [text.archived]);
    }
    return Labeled(
      label: text.lab,
      child: AppSelect<String>(
        initialValue: labels.containsKey(value) ? value : null,
        // As tall as a name with its place needs.
        isDense: false,
        itemHeight: null,
        decoration: InputDecoration(
          hintText: text.labPlaceholder,
          errorText: errorText,
        ),
        validator: (chosen) => chosen == null ? text.chooseLab : null,
        items: [
          for (final MapEntry(:key, :value) in labels.entries)
            choiceItem(context, 'lab-$key', key, value, places[key]),
        ],
        onChanged: onChanged,
      ),
    );
  }
}
