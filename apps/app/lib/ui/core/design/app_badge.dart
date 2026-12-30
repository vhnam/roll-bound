import 'package:material_ui/material_ui.dart';

import 'package:rollbound/ui/core/design/theme.dart';
import 'package:rollbound/ui/core/design/tokens.dart';

/// The web's badge variants.
enum BadgeTone {
  primary,
  secondary,
  outline,
  success,
  warning,
  info,
  destructive,
}

/// A short status in words; color is never the only cue.
class AppBadge extends StatelessWidget {
  const AppBadge(this.label, {super.key, this.tone = BadgeTone.secondary});

  final String label;
  final BadgeTone tone;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final status = theme.extension<StatusColors>()!;
    // The web's `bg-<color>/10`, `/20` on a dark page.
    (Color, Color) tinted(Color color) => (
      color.withValues(alpha: theme.brightness == Brightness.dark ? 0.2 : 0.1),
      color,
    );
    final (background, foreground) = switch (tone) {
      BadgeTone.primary => (colors.primary, colors.onPrimary),
      BadgeTone.secondary => (colors.secondary, colors.onSecondary),
      BadgeTone.outline => (Colors.transparent, colors.onSurface),
      BadgeTone.success => tinted(status.success),
      BadgeTone.warning => tinted(status.warning),
      BadgeTone.info => tinted(status.info),
      BadgeTone.destructive => tinted(colors.error),
    };
    return DecoratedBox(
      decoration: BoxDecoration(
        color: background,
        border: Border.all(
          color: tone == BadgeTone.outline
              ? colors.outlineVariant
              : Colors.transparent,
        ),
      ),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: Space.sm, vertical: 2),
        child: Text(
          label,
          style: captionStyle.copyWith(
            color: foreground,
            fontWeight: FontWeight.w500,
          ),
        ),
      ),
    );
  }
}
