import 'package:material_ui/material_ui.dart';

import 'package:rollbound/ui/core/design/tokens.dart';

/// An icon on a light tint of its color, in front of a row.
class IconTile extends StatelessWidget {
  const IconTile(this.icon, {super.key, required this.color});

  final IconData icon;
  final Color color;

  @override
  Widget build(BuildContext context) => ColoredBox(
    color: color.withValues(alpha: 0.15),
    child: Padding(
      padding: const EdgeInsets.all(Space.sm),
      child: Icon(icon, color: color, size: iconSize),
    ),
  );
}
