/// The web's button variants. `FilledButton` is its default, `OutlinedButton`
/// its outline and `TextButton` its ghost; these are the other two.
library;

import 'package:material_ui/material_ui.dart';

ButtonStyle _filled(Color background, Color foreground) => ButtonStyle(
  backgroundColor: WidgetStateProperty.resolveWith(
    (states) => states.contains(WidgetState.disabled)
        ? background.withValues(alpha: background.a * 0.5)
        : background,
  ),
  foregroundColor: WidgetStateProperty.resolveWith(
    (states) => states.contains(WidgetState.disabled)
        ? foreground.withValues(alpha: 0.5)
        : foreground,
  ),
);

/// For a `FilledButton`.
ButtonStyle secondaryButtonStyle(BuildContext context) {
  final colors = Theme.of(context).colorScheme;
  return _filled(colors.secondary, colors.onSecondary);
}

/// For a `FilledButton`.
ButtonStyle destructiveButtonStyle(BuildContext context) {
  final theme = Theme.of(context);
  final error = theme.colorScheme.error;
  return _filled(
    error.withValues(alpha: theme.brightness == Brightness.dark ? 0.2 : 0.1),
    error,
  );
}
