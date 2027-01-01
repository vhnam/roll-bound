import 'package:material_ui/material_ui.dart';

import 'package:rollbound/domain/models/session.dart';
import 'package:rollbound/ui/core/design/icon_tile.dart';
import 'package:rollbound/ui/core/design/profile_card.dart';
import 'package:rollbound/ui/core/design/section.dart';
import 'package:rollbound/ui/core/design/shell.dart';
import 'package:rollbound/ui/core/design/theme.dart';
import 'package:rollbound/ui/core/design/tokens.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';

/// Who is signed in, the ways to what is theirs, and about the app.
class ProfileScreen extends StatelessWidget {
  const ProfileScreen({
    super.key,
    required this.user,
    required this.onGear,
    required this.onStocks,
    required this.onManageAccount,
    required this.onSettings,
    required this.onHelp,
  });

  final SessionUser user;
  final VoidCallback onGear, onStocks, onManageAccount, onSettings;

  /// Opens the website's help. False when the phone could not.
  final Future<bool> Function() onHelp;

  Future<void> _openHelp(BuildContext context) async {
    final text = AppLocalizations.of(context);
    final messenger = ScaffoldMessenger.of(context);
    if (await onHelp()) return;
    messenger.showSnackBar(SnackBar(content: Text(text.linkFailed)));
  }

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    final theme = Theme.of(context);
    final status = theme.extension<StatusColors>()!;
    final neutral = theme.colorScheme.onSurfaceVariant;
    Widget entry(
      String key,
      IconData icon,
      Color color,
      String title,
      VoidCallback onTap,
    ) => ListTile(
      key: Key(key),
      leading: IconTile(icon, color: color),
      title: Text(title),
      trailing: const Icon(Icons.chevron_right),
      onTap: onTap,
    );
    return Scaffold(
      appBar: AppBar(title: Text(text.profile)),
      body: PageBody(
        child: ListView(
          padding: const EdgeInsets.all(Space.lg),
          children: [
            ProfileCard(user),
            const SizedBox(height: Space.lg),
            Section(
              title: text.account,
              divided: true,
              children: [
                entry(
                  'profile-gear',
                  Icons.photo_camera_outlined,
                  status.info,
                  text.gear,
                  onGear,
                ),
                entry(
                  'profile-stocks',
                  Icons.local_movies_outlined,
                  status.warning,
                  text.filmStocks,
                  onStocks,
                ),
                entry(
                  'manage-account',
                  Icons.manage_accounts_outlined,
                  status.success,
                  text.manageAccount,
                  onManageAccount,
                ),
                entry(
                  'profile-settings',
                  Icons.tune,
                  neutral,
                  text.settings,
                  onSettings,
                ),
              ],
            ),
            const SizedBox(height: Space.lg),
            Section(
              title: text.about,
              divided: true,
              children: [
                ListTile(
                  key: const Key('help'),
                  leading: IconTile(Icons.help_outline, color: status.info),
                  title: Text(text.helpAndFaq),
                  trailing: const Icon(Icons.open_in_new),
                  onTap: () => _openHelp(context),
                ),
                ListTile(
                  leading: IconTile(Icons.info_outline, color: neutral),
                  title: Text(text.version),
                  trailing: const Text('TBD'),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
