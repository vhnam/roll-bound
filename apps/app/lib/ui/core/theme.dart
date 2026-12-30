import 'package:material_ui/material_ui.dart';

// The web theme, copied from packages/ui: globals.css (oklch there), fonts.ts and
// the shapes and sizes of its components. Buttons keep a 48 px touch target
// around their 32 px.
// shortcut: copied by hand, so a theme change on the web must be copied too;
// generate this file when that is missed once.

const _bodyFont = 'Geist Mono';
const _headingFont = 'Space Grotesk';

/// The web's components are `rounded-none`.
const _shape = RoundedRectangleBorder();

/// The web's `text-xs`, of buttons, labels and fields.
const fieldTextStyle = TextStyle(
  fontFamily: _bodyFont,
  fontSize: 12,
  height: 4 / 3,
  letterSpacing: 0,
);

/// The web's `--success`, `--warning` and `--info`, which Material has no role for.
class StatusColors extends ThemeExtension<StatusColors> {
  const StatusColors({
    required this.success,
    required this.warning,
    required this.info,
  });

  final Color success;
  final Color warning;
  final Color info;

  @override
  StatusColors copyWith({Color? success, Color? warning, Color? info}) =>
      StatusColors(
        success: success ?? this.success,
        warning: warning ?? this.warning,
        info: info ?? this.info,
      );

  @override
  StatusColors lerp(StatusColors? other, double fraction) => other == null
      ? this
      : StatusColors(
          success: Color.lerp(success, other.success, fraction)!,
          warning: Color.lerp(warning, other.warning, fraction)!,
          info: Color.lerp(info, other.info, fraction)!,
        );
}

final lightTheme = _theme(
  const StatusColors(
    success: Color(0xFF016630),
    warning: Color(0xFF894B00),
    info: Color(0xFF1447E6),
  ),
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
  const StatusColors(
    success: Color(0xFF05DF72),
    warning: Color(0xFFFDC700),
    info: Color(0xFF51A2FF),
  ),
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

ThemeData _theme(StatusColors status, ColorScheme colors) {
  final base = ThemeData(colorScheme: colors, fontFamily: _bodyFont);
  TextStyle heading(TextStyle? style) =>
      style!.copyWith(fontFamily: _headingFont);
  final text = base.textTheme;
  // The web's text links and outline buttons are foreground colored: primary on
  // a dark page is too faint for text.
  // The web's `dark:bg-input/30` on fields and outline buttons.
  final fill = colors.brightness == Brightness.dark
      ? const Color(0x0BFFFFFF)
      : null;
  // The web's `h-8 px-2.5 text-xs font-medium`, and `disabled:opacity-50`.
  ButtonStyle button({
    required Color foreground,
    Color? background,
    BorderSide? side,
  }) => ButtonStyle(
    shape: const WidgetStatePropertyAll(_shape),
    minimumSize: const WidgetStatePropertyAll(Size(32, 32)),
    padding: const WidgetStatePropertyAll(EdgeInsets.symmetric(horizontal: 10)),
    textStyle: WidgetStatePropertyAll(
      fieldTextStyle.copyWith(fontWeight: FontWeight.w500),
    ),
    iconSize: const WidgetStatePropertyAll(16),
    foregroundColor: WidgetStateProperty.resolveWith(
      (states) => states.contains(WidgetState.disabled)
          ? foreground.withValues(alpha: 0.5)
          : foreground,
    ),
    backgroundColor: background == null
        ? null
        : WidgetStateProperty.resolveWith(
            (states) => states.contains(WidgetState.disabled)
                ? background.withValues(alpha: background.a * 0.5)
                : background,
          ),
    side: side == null ? null : WidgetStatePropertyAll(side),
  );
  OutlineInputBorder field(Color color, [double width = 1]) =>
      OutlineInputBorder(
        borderRadius: BorderRadius.zero,
        borderSide: BorderSide(color: color, width: width),
      );
  return base.copyWith(
    extensions: [status],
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
      // The web's `ring-foreground/10`.
      shape: RoundedRectangleBorder(
        side: BorderSide(color: colors.onSurface.withValues(alpha: 0.1)),
      ),
    ),
    chipTheme: const ChipThemeData(shape: _shape),
    dialogTheme: const DialogThemeData(shape: _shape),
    datePickerTheme: const DatePickerThemeData(
      shape: _shape,
      dayShape: WidgetStatePropertyAll(_shape),
      yearShape: WidgetStatePropertyAll(_shape),
    ),
    floatingActionButtonTheme: FloatingActionButtonThemeData(
      backgroundColor: colors.primary,
      foregroundColor: colors.onPrimary,
      shape: _shape,
    ),
    navigationBarTheme: const NavigationBarThemeData(indicatorShape: _shape),
    inputDecorationTheme: InputDecorationThemeData(
      // The web's `h-8 px-2.5`, and `py-2` of its textarea.
      isDense: true,
      contentPadding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
      prefixIconConstraints: const BoxConstraints(minWidth: 32, minHeight: 32),
      suffixIconConstraints: const BoxConstraints(minWidth: 32, minHeight: 32),
      hintStyle: fieldTextStyle.copyWith(color: colors.onSurfaceVariant),
      errorStyle: fieldTextStyle.copyWith(color: colors.error),
      helperStyle: fieldTextStyle.copyWith(color: colors.onSurfaceVariant),
      filled: fill != null,
      fillColor: fill,
      border: field(colors.outline),
      enabledBorder: field(colors.outline),
      // The web's `--ring`.
      focusedBorder: field(const Color(0xFF7C6D67), 2),
      errorBorder: field(colors.error),
      focusedErrorBorder: field(colors.error, 2),
    ),
    textSelectionTheme: TextSelectionThemeData(cursorColor: colors.onSurface),
    filledButtonTheme: FilledButtonThemeData(
      style: button(foreground: colors.onPrimary, background: colors.primary),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: button(
        foreground: colors.onSurface,
        background: fill ?? colors.surface,
        side: BorderSide(color: colors.outline),
      ),
    ),
    textButtonTheme: TextButtonThemeData(
      style: button(foreground: colors.onSurface),
    ),
    // The web's `size-8` icon button.
    iconButtonTheme: IconButtonThemeData(
      style: IconButton.styleFrom(
        shape: _shape,
        minimumSize: const Size(32, 32),
        padding: EdgeInsets.zero,
        iconSize: 16,
      ),
    ),
  );
}
