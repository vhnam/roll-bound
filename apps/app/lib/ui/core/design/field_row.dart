import 'package:material_ui/material_ui.dart';

import 'package:rollbound/ui/core/design/tokens.dart';

/// One row of a divided details card: the label, then its value at the end.
class FieldRow extends StatelessWidget {
  const FieldRow({
    super.key,
    required this.label,
    required this.child,
    this.onTap,
    this.stacked = false,
  });

  /// Whether [value] is too long to sit beside its label.
  static bool isLong(String value) => value.length > 24 || value.contains('\n');

  final String label;
  final Widget child;

  /// Makes the whole row open what its value names, marked with a chevron.
  final VoidCallback? onTap;

  /// Puts the value under the label, for text that wraps.
  final bool stacked;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final name = Text(
      label,
      style: theme.textTheme.bodyMedium!.copyWith(
        color: theme.colorScheme.onSurfaceVariant,
      ),
    );
    final row = Padding(
      padding: const EdgeInsets.symmetric(
        horizontal: Space.lg,
        vertical: Space.md,
      ),
      child: stacked
          ? Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              spacing: Space.xs,
              children: [name, child],
            )
          : Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: Space.md,
              children: [
                Expanded(flex: 2, child: name),
                Expanded(
                  flex: 3,
                  child: DefaultTextStyle.merge(
                    textAlign: TextAlign.end,
                    child: Align(
                      alignment: AlignmentDirectional.topEnd,
                      child: child,
                    ),
                  ),
                ),
                if (onTap != null)
                  const Icon(Icons.chevron_right, size: iconSize),
              ],
            ),
    );
    if (onTap == null) return MergeSemantics(child: row);
    return MergeSemantics(
      child: Semantics(
        button: true,
        // A row is over 48 high with its padding, a full touch target.
        child: InkWell(
          onTap: onTap,
          child: ConstrainedBox(
            constraints: const BoxConstraints(minHeight: 48),
            child: Center(heightFactor: 1, child: row),
          ),
        ),
      ),
    );
  }
}
