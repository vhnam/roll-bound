import 'package:material_ui/material_ui.dart';

import 'package:rollbound/ui/core/design/tokens.dart';

/// The web's details card and list frame: a titled bar over its content.
class Section extends StatelessWidget {
  const Section({
    super.key,
    required this.title,
    required this.children,
    this.divided = false,
  });

  final String title;
  final List<Widget> children;

  /// For rows, which have their own padding, with a line between them.
  final bool divided;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final content = Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: divided ? 0 : Space.md,
      children: divided
          ? ListTile.divideTiles(context: context, tiles: children).toList()
          : children,
    );
    return Card(
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Semantics(
            header: true,
            child: DecoratedBox(
              decoration: BoxDecoration(
                color: theme.colorScheme.surfaceContainerHighest.withValues(
                  alpha: 0.5,
                ),
                border: Border(
                  bottom: BorderSide(color: theme.colorScheme.outlineVariant),
                ),
              ),
              child: Padding(
                padding: const EdgeInsets.symmetric(
                  horizontal: Space.lg,
                  vertical: Space.md,
                ),
                child: Text(title, style: theme.textTheme.titleSmall),
              ),
            ),
          ),
          // Material, so that a pressed row shows over the card.
          Material(
            type: MaterialType.transparency,
            child: divided
                ? content
                : Padding(
                    padding: const EdgeInsets.all(Space.lg),
                    child: content,
                  ),
          ),
        ],
      ),
    );
  }
}
