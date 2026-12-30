import 'package:material_ui/material_ui.dart';

// The web theme, copied from packages/ui: globals.css (oklch there) and fonts.ts.
// shortcut: copied by hand, so a theme change on the web must be copied too;
// generate this file when that is missed once.

const _bodyFont = 'Geist Mono';
const _headingFont = 'Space Grotesk';

/// `--radius`: cards, fields and buttons.
const _radius = BorderRadius.all(Radius.circular(10));

final lightTheme = _theme(
  const ColorScheme.light(
    primary: Color(0xFFCA3500),
    onPrimary: Color(0xFFFFF7ED),
    secondary: Color(0xFFF4F4F5),
    onSecondary: Color(0xFF18181B),
    secondaryContainer: Color(0xFFF4F4F5),
    onSecondaryContainer: Color(0xFF18181B),
    surface: Color(0xFFFFFFFF),
    onSurface: Color(0xFF0C0A09),
    surfaceContainerLow: Color(0xFFFFFFFF),
    surfaceContainerHighest: Color(0xFFF3F1F1),
    onSurfaceVariant: Color(0xFF7C6D67),
    error: Color(0xFFC10007),
    onError: Color(0xFFFFFFFF),
    outline: Color(0xFFE8E4E3),
    outlineVariant: Color(0xFFE8E4E3),
  ),
);

final darkTheme = _theme(
  const ColorScheme.dark(
    primary: Color(0xFF9F2D00),
    onPrimary: Color(0xFFFFF7ED),
    secondary: Color(0xFF27272A),
    onSecondary: Color(0xFFFAFAFA),
    secondaryContainer: Color(0xFF27272A),
    onSecondaryContainer: Color(0xFFFAFAFA),
    surface: Color(0xFF0C0A09),
    onSurface: Color(0xFFFBFAF9),
    surfaceContainerLow: Color(0xFF1D1816),
    surfaceContainerHighest: Color(0xFF2B2422),
    onSurfaceVariant: Color(0xFFABA09C),
    error: Color(0xFFFF6467),
    onError: Color(0xFF0C0A09),
    outline: Color(0x26FFFFFF),
    outlineVariant: Color(0x1AFFFFFF),
  ),
);

ThemeData _theme(ColorScheme colors) {
  final base = ThemeData(colorScheme: colors, fontFamily: _bodyFont);
  TextStyle heading(TextStyle? style) =>
      style!.copyWith(fontFamily: _headingFont);
  final text = base.textTheme;
  // The web's text links and outline buttons are foreground colored: primary on
  // a dark page is too faint for text.
  const shape = RoundedRectangleBorder(borderRadius: _radius);
  const buttonSize = Size(64, 48);
  OutlineInputBorder field(Color color, [double width = 1]) =>
      OutlineInputBorder(
        borderRadius: _radius,
        borderSide: BorderSide(color: color, width: width),
      );
  return base.copyWith(
    textTheme: text.copyWith(
      displayLarge: heading(text.displayLarge),
      displayMedium: heading(text.displayMedium),
      displaySmall: heading(text.displaySmall),
      headlineLarge: heading(text.headlineLarge),
      headlineMedium: heading(text.headlineMedium),
      headlineSmall: heading(text.headlineSmall),
      titleLarge: heading(text.titleLarge),
      titleMedium: heading(text.titleMedium),
      titleSmall: heading(text.titleSmall),
    ),
    appBarTheme: const AppBarThemeData(
      backgroundColor: Colors.transparent,
      scrolledUnderElevation: 0,
    ),
    cardTheme: CardThemeData(
      elevation: 0,
      margin: EdgeInsets.zero,
      shape: RoundedRectangleBorder(
        borderRadius: _radius,
        side: BorderSide(color: colors.outlineVariant),
      ),
    ),
    inputDecorationTheme: InputDecorationThemeData(
      border: field(colors.outline),
      enabledBorder: field(colors.outline),
      // The web's `--ring`.
      focusedBorder: field(const Color(0xFF7C6D67), 2),
      errorBorder: field(colors.error),
      focusedErrorBorder: field(colors.error, 2),
    ),
    textSelectionTheme: TextSelectionThemeData(cursorColor: colors.onSurface),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(shape: shape, minimumSize: buttonSize),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        shape: shape,
        minimumSize: buttonSize,
        foregroundColor: colors.onSurface,
      ),
    ),
    textButtonTheme: TextButtonThemeData(
      style: TextButton.styleFrom(
        shape: shape,
        minimumSize: buttonSize,
        foregroundColor: colors.onSurface,
      ),
    ),
  );
}
