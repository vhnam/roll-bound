import 'package:material_ui/material_ui.dart';

import 'package:rollbound/ui/core/design/tokens.dart';

/// The web's `Empty`: what is missing, and what to do about it.
class EmptyState extends StatelessWidget {
  const EmptyState({
    super.key,
    required this.icon,
    required this.title,
    this.description,
    this.action,
  });

  final IconData icon;
  final String title;
  final String? description;
  final Widget? action;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Padding(
      padding: const EdgeInsets.all(Space.xl),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        spacing: Space.sm,
        children: [
          ColoredBox(
            color: colors.surfaceContainerHighest,
            child: Padding(
              padding: const EdgeInsets.all(Space.sm),
              child: Icon(icon, size: iconSize, color: colors.onSurface),
            ),
          ),
          Text(title, textAlign: TextAlign.center, style: headingStyle),
          if (description != null)
            Text(
              description!,
              textAlign: TextAlign.center,
              style: fieldTextStyle.copyWith(color: colors.onSurfaceVariant),
            ),
          ?action,
        ],
      ),
    );
  }
}
