import 'package:material_ui/material_ui.dart';

import 'package:rollbound/ui/core/design/labeled.dart';
import 'package:rollbound/ui/core/design/tokens.dart';
import 'package:rollbound/ui/core/format.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';

/// An optional day up to today, chosen in the platform's calendar.
class DateField extends StatelessWidget {
  const DateField({
    super.key,
    required this.label,
    required this.value,
    required this.today,
    required this.onChanged,
    this.errorText,
    this.rule,
  });

  final String label;

  /// "yyyy-mm-dd", or null when not recorded.
  final String? value;
  final DateTime today;
  final ValueChanged<String?> onChanged;
  final String? errorText;

  /// What is wrong with the day, asked when the form is validated.
  final String? Function()? rule;

  @override
  Widget build(BuildContext context) => FormField<void>(
    validator: (_) => rule?.call(),
    builder: (field) => _field(context, field.errorText ?? errorText),
  );

  Widget _field(BuildContext context, String? error) {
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
            hintText: text.datePlaceholder,
            errorText: error,
            errorMaxLines: 3,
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
