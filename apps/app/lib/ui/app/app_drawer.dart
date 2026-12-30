import 'package:material_ui/material_ui.dart';

import 'package:rollbound/domain/models/session.dart';
import 'package:rollbound/ui/core/design/user_avatar.dart';
import 'package:rollbound/ui/core/design/theme.dart';
import 'package:rollbound/ui/core/design/tokens.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';
import 'package:rollbound/ui/features/film_rolls/view_models/rolls_view_model.dart';

/// Who is signed in with their counts, then what is rarely opened.
class AppDrawer extends StatelessWidget {
  const AppDrawer({
    super.key,
    required this.user,
    required this.rolls,
    required this.onProfile,
    required this.onSettings,
    required this.onHelp,
    required this.onGear,
    required this.onStocks,
  });

  final SessionUser user;
  final RollsViewModel rolls;
  final VoidCallback onProfile, onSettings, onHelp, onGear, onStocks;

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    final theme = Theme.of(context);
    final status = theme.extension<StatusColors>()!;
    return Drawer(
      child: SafeArea(
        child: ListenableBuilder(
          listenable: rolls,
          builder: (context, _) {
            final all = rolls.all;
            final cameras = rolls.cameras?.where((camera) => camera.owned);
            return ListView(
              padding: const EdgeInsets.all(Space.lg),
              children: [
                _card([
                  ListTile(
                    key: const Key('profile'),
                    onTap: onProfile,
                    contentPadding: const EdgeInsets.all(Space.lg),
                    leading: UserAvatar(user),
                    title: Text(user.name),
                    subtitle: Text(user.email),
                  ),
                  const Divider(),
                  Padding(
                    padding: const EdgeInsets.symmetric(vertical: Space.md),
                    child: Row(
                      children: [
                        _stat(theme, all?.length, text.rollsStat),
                        _stat(
                          theme,
                          all?.fold<int>(
                            0,
                            (sum, roll) =>
                                sum + (roll.loading?.exposedFrames ?? 0),
                          ),
                          text.exposuresStat,
                        ),
                        _stat(theme, cameras?.length, text.camerasStat),
                      ],
                    ),
                  ),
                ]),
                Padding(
                  padding: const EdgeInsets.fromLTRB(
                    Space.sm,
                    Space.xl,
                    Space.sm,
                    Space.sm,
                  ),
                  child: Semantics(
                    header: true,
                    child: Text(
                      text.myGear.toUpperCase(),
                      style: theme.textTheme.bodySmall?.copyWith(
                        letterSpacing: 2,
                      ),
                    ),
                  ),
                ),
                _card([
                  _entry(
                    key: 'nav-gear',
                    icon: Icons.photo_camera_outlined,
                    color: status.info,
                    title: text.gear,
                    subtitle: cameras == null
                        ? null
                        : text.cameraCount(cameras.length),
                    onTap: onGear,
                  ),
                  const Divider(indent: 72),
                  _entry(
                    key: 'nav-stocks',
                    icon: Icons.local_movies_outlined,
                    color: status.warning,
                    title: text.filmStocks,
                    subtitle: text.stocksHint,
                    onTap: onStocks,
                  ),
                ]),
                const SizedBox(height: Space.lg),
                Row(
                  spacing: Space.sm,
                  children: [
                    Expanded(
                      child: OutlinedButton.icon(
                        key: const Key('settings'),
                        icon: const Icon(Icons.tune),
                        label: Text(text.settings),
                        onPressed: onSettings,
                      ),
                    ),
                    Expanded(
                      child: OutlinedButton.icon(
                        key: const Key('drawer-help'),
                        icon: const Icon(Icons.help_outline),
                        label: Text(text.help),
                        onPressed: onHelp,
                      ),
                    ),
                  ],
                ),
              ],
            );
          },
        ),
      ),
    );
  }

  Widget _card(List<Widget> children) => Card(
    clipBehavior: Clip.antiAlias,
    // Material, so that a pressed row shows over the card.
    child: Material(
      type: MaterialType.transparency,
      child: Column(children: children),
    ),
  );

  /// A dash until read: not knowing is not having none.
  Widget _stat(ThemeData theme, int? count, String Function(int) label) =>
      Expanded(
        child: MergeSemantics(
          child: Column(
            children: [
              Text('${count ?? '–'}', style: theme.textTheme.titleLarge),
              Text(label(count ?? 0), style: theme.textTheme.bodySmall),
            ],
          ),
        ),
      );

  Widget _entry({
    required String key,
    required IconData icon,
    required Color color,
    required String title,
    required String? subtitle,
    required VoidCallback onTap,
  }) => ListTile(
    key: Key(key),
    minVerticalPadding: Space.md,
    leading: ColoredBox(
      color: color.withValues(alpha: 0.15),
      child: Padding(
        padding: const EdgeInsets.all(Space.sm),
        child: Icon(icon, color: color, size: iconSize),
      ),
    ),
    title: Text(title),
    subtitle: subtitle == null ? null : Text(subtitle),
    trailing: const Icon(Icons.chevron_right),
    onTap: onTap,
  );
}
