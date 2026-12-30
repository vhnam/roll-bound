import 'package:material_ui/material_ui.dart';

import 'package:rollbound/ui/core/design/tokens.dart';

// The web theme, copied from packages/ui: globals.css (oklch there, in Display P3
// here where sRGB cannot hold the color), fonts.ts and
// the shapes of its components. Sizes are a phone's: 48 px controls and 14 px
// text, where the web has 32 and 12.
// shortcut: copied by hand, so a theme change on the web must be copied too;
// generate this file when that is missed once.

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
    warning: Color.from(
      alpha: 1,
      red: 0.503,
      green: 0.305,
      blue: 0.076,
      colorSpace: ColorSpace.displayP3,
    ),
    info: Color(0xFF1447E6),
  ),
  const ColorScheme.light(
    primary: Color.from(
      alpha: 1,
      red: 0.73,
      green: 0.257,
      blue: 0.051,
      colorSpace: ColorSpace.displayP3,
    ),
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
    error: Color.from(
      alpha: 1,
      red: 0.693,
      green: 0.116,
      blue: 0.105,
      colorSpace: ColorSpace.displayP3,
    ),
    onError: Color(0xFFFFFFFF),
    outline: Color(0xFFE8E4E3),
    outlineVariant: Color(0xFFE8E4E3),
  ),
);

final darkTheme = _theme(
  const StatusColors(
    success: Color(0xFF05DF72),
    warning: Color.from(
      alpha: 1,
      red: 0.96,
      green: 0.79,
      blue: 0.059,
      colorSpace: ColorSpace.displayP3,
    ),
    info: Color.from(
      alpha: 1,
      red: 0.397,
      green: 0.628,
      blue: 0.992,
      colorSpace: ColorSpace.displayP3,
    ),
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
    error: Color.from(
      alpha: 1,
      red: 0.934,
      green: 0.432,
      blue: 0.423,
      colorSpace: ColorSpace.displayP3,
    ),
    onError: Color(0xFF0C0A09),
    outline: Color(0x26FFFFFF),
    outlineVariant: Color(0x1AFFFFFF),
  ),
);

ThemeData _theme(StatusColors status, ColorScheme colors) {
  final base = ThemeData(colorScheme: colors, fontFamily: bodyFont);
  TextStyle role(TextStyle style, [Color? color]) =>
      style.copyWith(color: color ?? colors.onSurface);
  final muted = colors.onSurfaceVariant;
  // The web's text links and outline buttons are foreground colored: primary on
  // a dark page is too faint for text.
  // The web's `dark:bg-input/30` on fields and outline buttons.
  final fill = colors.brightness == Brightness.dark
      ? const Color(0x0BFFFFFF)
      : null;
  // The web's `font-medium` and `disabled:opacity-50`, at a phone's size.
  ButtonStyle button({
    required Color foreground,
    Color? background,
    BorderSide? side,
  }) => ButtonStyle(
    shape: const WidgetStatePropertyAll(squareShape),
    minimumSize: const WidgetStatePropertyAll(Size(64, controlHeight)),
    padding: const WidgetStatePropertyAll(EdgeInsets.symmetric(horizontal: 16)),
    textStyle: WidgetStatePropertyAll(
      fieldTextStyle.copyWith(fontWeight: FontWeight.w500),
    ),
    iconSize: const WidgetStatePropertyAll(iconSize),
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
  // The web's `ring-1 ring-foreground/10`.
  final ring = RoundedRectangleBorder(
    side: BorderSide(color: colors.onSurface.withValues(alpha: 0.1)),
  );
  return base.copyWith(
    extensions: [status],
    textTheme: base.textTheme.copyWith(
      headlineSmall: role(titleStyle),
      titleLarge: role(titleStyle),
      titleMedium: role(headingStyle),
      titleSmall: role(headingStyle.copyWith(fontSize: 14, height: 10 / 7)),
      bodyLarge: role(fieldTextStyle),
      bodyMedium: role(fieldTextStyle),
      bodySmall: role(captionStyle, muted),
      labelLarge: role(fieldTextStyle.copyWith(fontWeight: FontWeight.w500)),
      labelMedium: role(captionStyle),
      labelSmall: role(captionStyle),
    ),
    appBarTheme: AppBarThemeData(
      backgroundColor: Colors.transparent,
      scrolledUnderElevation: 0,
      titleTextStyle: role(titleStyle),
      // The web's header has a line under it.
      shape: Border(bottom: BorderSide(color: colors.outlineVariant)),
    ),
    cardTheme: CardThemeData(
      elevation: 0,
      margin: EdgeInsets.zero,
      shape: ring,
    ),
    chipTheme: const ChipThemeData(shape: squareShape),
    // The web's `AlertDialog`: popover colors and a thin ring.
    dialogTheme: DialogThemeData(
      backgroundColor: colors.surfaceContainerLow,
      elevation: 0,
      shape: ring,
      titleTextStyle: role(headingStyle),
      contentTextStyle: role(fieldTextStyle, muted),
    ),
    // The web's `Toast`.
    snackBarTheme: SnackBarThemeData(
      behavior: SnackBarBehavior.floating,
      backgroundColor: colors.surfaceContainerLow,
      contentTextStyle: role(fieldTextStyle),
      shape: ring,
    ),
    checkboxTheme: CheckboxThemeData(
      shape: squareShape,
      side: BorderSide(color: colors.outline, width: 1.5),
    ),
    listTileTheme: ListTileThemeData(
      contentPadding: const EdgeInsets.symmetric(horizontal: Space.lg),
      titleTextStyle: role(
        fieldTextStyle.copyWith(fontWeight: FontWeight.w500),
      ),
      subtitleTextStyle: role(captionStyle, muted),
    ),
    dividerTheme: DividerThemeData(color: colors.outlineVariant, space: 1),
    tabBarTheme: TabBarThemeData(
      indicator: UnderlineTabIndicator(
        borderSide: BorderSide(color: colors.primary, width: 2),
      ),
      indicatorSize: TabBarIndicatorSize.tab,
      dividerColor: colors.outlineVariant,
      labelColor: colors.onSurface,
      unselectedLabelColor: muted,
      labelStyle: fieldTextStyle.copyWith(fontWeight: FontWeight.w500),
      unselectedLabelStyle: fieldTextStyle,
    ),
    datePickerTheme: const DatePickerThemeData(
      shape: squareShape,
      dayShape: WidgetStatePropertyAll(squareShape),
      yearShape: WidgetStatePropertyAll(squareShape),
    ),
    floatingActionButtonTheme: FloatingActionButtonThemeData(
      backgroundColor: colors.primary,
      foregroundColor: colors.onPrimary,
      shape: squareShape,
    ),
    navigationBarTheme: const NavigationBarThemeData(
      indicatorShape: squareShape,
    ),
    inputDecorationTheme: InputDecorationThemeData(
      isDense: true,
      contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 14),
      prefixIconConstraints: const BoxConstraints(minWidth: 48, minHeight: 48),
      suffixIconConstraints: const BoxConstraints(minWidth: 48, minHeight: 48),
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
    iconButtonTheme: IconButtonThemeData(
      style: IconButton.styleFrom(shape: squareShape),
    ),
  );
}
