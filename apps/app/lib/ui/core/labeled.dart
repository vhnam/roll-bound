import 'package:material_ui/material_ui.dart';

import 'package:rollbound/ui/core/theme.dart';

/// A form control under its label, always shown, as on the web.
class Labeled extends StatelessWidget {
  const Labeled({super.key, required this.label, required this.child});

  final String label;
  final Widget child;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    mainAxisSize: MainAxisSize.min,
    spacing: 8,
    children: [
      // Read with the control instead, so a screen reader names it.
      ExcludeSemantics(
        child: Text(
          label,
          style: fieldTextStyle.copyWith(
            color: Theme.of(context).colorScheme.onSurface,
          ),
        ),
      ),
      Semantics(
        label: label,
        child: FieldText(child: child),
      ),
    ],
  );
}

/// The web's text and icon size inside a field, where Material's are larger.
class FieldText extends StatelessWidget {
  const FieldText({super.key, required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final style = fieldTextStyle.copyWith(color: theme.colorScheme.onSurface);
    return Theme(
      data: theme.copyWith(
        // A text field reads bodyLarge, and a dropdown titleMedium.
        textTheme: theme.textTheme.copyWith(
          bodyLarge: style,
          titleMedium: style,
        ),
        iconTheme: theme.iconTheme.copyWith(size: 16),
        // An icon button inside a field must not make it taller than 32.
        iconButtonTheme: IconButtonThemeData(
          style: theme.iconButtonTheme.style!.copyWith(
            tapTargetSize: MaterialTapTargetSize.shrinkWrap,
          ),
        ),
        // A dropdown is at least 24 tall inside, where a text line is 16.
        inputDecorationTheme: child is DropdownButtonFormField
            ? theme.inputDecorationTheme.copyWith(
                contentPadding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 4,
                ),
              )
            : null,
      ),
      child: child,
    );
  }
}
