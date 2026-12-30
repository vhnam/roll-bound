import 'package:material_ui/material_ui.dart';

import 'package:rollbound/ui/core/labeled.dart';
import 'package:rollbound/domain/models/film_roll.dart';
import 'package:rollbound/ui/core/format.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';
import 'package:rollbound/ui/core/theme.dart';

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
    return Labeled(
      label: label,
      child: InkWell(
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
          child: value == null
              ? null
              : Text(formatDate(value!, locale), style: fieldTextStyle),
        ),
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
  Widget build(BuildContext context) => Labeled(
    label: label,
    child: TextFormField(
      controller: controller,
      keyboardType: TextInputType.number,
      decoration: InputDecoration(errorText: errorText),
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
    this.errorText,
    this.maxLength = 1000,
    this.requiredMessage,
  });

  final TextEditingController controller;
  final String label;
  final String? errorText, requiredMessage;
  final int maxLength;

  @override
  Widget build(BuildContext context) => Labeled(
    label: label,
    child: TextFormField(
      controller: controller,
      validator: (value) => value!.trim().isEmpty ? requiredMessage : null,
      maxLength: maxLength,
      minLines: 3,
      maxLines: null,
      textCapitalization: TextCapitalization.sentences,
      decoration: InputDecoration(errorText: errorText, errorMaxLines: 3),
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
        Labeled(
          label: label,
          child: TextFormField(
            key: amountKey,
            controller: amount,
            keyboardType: const TextInputType.numberWithOptions(decimal: true),
            decoration: InputDecoration(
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
