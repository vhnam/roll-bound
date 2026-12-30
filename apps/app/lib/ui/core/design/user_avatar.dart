import 'package:material_ui/material_ui.dart';

import 'package:rollbound/domain/models/session.dart';

/// The web's `UserAvatar`: the account's picture, or up to two initials when
/// there is none or it fails to load.
class UserAvatar extends StatelessWidget {
  const UserAvatar(this.user, {super.key});

  final SessionUser user;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final image = user.image;
    final initials = user.name
        .split(RegExp(r'\s+'))
        .where((word) => word.isNotEmpty)
        .take(2)
        .map((word) => word.characters.first.toUpperCase())
        .join();
    // The name is always beside it.
    return ExcludeSemantics(
      child: CircleAvatar(
        backgroundColor: colors.surfaceContainerHighest,
        foregroundColor: colors.onSurfaceVariant,
        foregroundImage: image == null ? null : NetworkImage(image),
        // The initials stay.
        onForegroundImageError: image == null ? null : (_, _) {},
        child: Text(initials),
      ),
    );
  }
}
