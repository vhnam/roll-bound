import 'package:material_ui/material_ui.dart';

import 'package:rollbound/domain/models/session.dart';
import 'package:rollbound/ui/core/design/tokens.dart';
import 'package:rollbound/ui/core/design/user_avatar.dart';

/// Who is signed in: the picture, name and email.
class ProfileCard extends StatelessWidget {
  const ProfileCard(this.user, {super.key, this.onTap});

  final SessionUser user;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) => Card(
    clipBehavior: Clip.antiAlias,
    // Material, so that a pressed card shows it.
    child: Material(
      type: MaterialType.transparency,
      child: ListTile(
        contentPadding: const EdgeInsets.all(Space.lg),
        leading: UserAvatar(user),
        title: Text(user.name),
        subtitle: Text(user.email),
        trailing: onTap == null ? null : const Icon(Icons.chevron_right),
        onTap: onTap,
      ),
    ),
  );
}
