import 'package:material_ui/material_ui.dart';

import 'package:rollbound/ui/core/design/tokens.dart';

/// The web's `Alert`: something to know before going on.
class Notice extends StatelessWidget {
  const Notice({super.key, required this.child, this.error = false});

  final Widget child;
  final bool error;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(Space.md),
        child: DefaultTextStyle.merge(
          style: fieldTextStyle.copyWith(
            color: error ? colors.error : colors.onSurface,
          ),
          child: child,
        ),
      ),
    );
  }
}
