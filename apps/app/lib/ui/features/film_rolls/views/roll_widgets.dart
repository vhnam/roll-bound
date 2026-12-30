import 'package:material_ui/material_ui.dart';

import 'package:rollbound/domain/models/film_roll.dart';
import 'package:rollbound/ui/features/film_rolls/view_models/rolls_view_model.dart';
import 'package:rollbound/ui/features/film_rolls/views/roll_screen.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';
import 'package:rollbound/ui/core/theme.dart';

/// The contract's code “other” is also the fallback of a select message.
String selectKey(String code) => code == 'other' ? 'otherCode' : code;

/// “135”, “120”, “Sheet film”, “16 mm”.
String formatLabel(AppLocalizations text, String format) =>
    text.formatName(selectKey(format.replaceFirst('mm', ' mm')));

String stockTitle(
  AppLocalizations text,
  String brand,
  String name,
  String format,
) => '$brand $name · ${formatLabel(text, format)}';

String rollTitle(AppLocalizations text, FilmRoll roll) =>
    stockTitle(text, roll.stockBrand, roll.stockName, roll.format);

/// Who developed the roll: the photographer or a lab; null when not recorded.
String? developedBy(AppLocalizations text, FilmRoll roll) =>
    roll.selfDeveloped ? text.selfDeveloped : roll.developmentLabName;

/// A short status in words; color is never the only cue.
class _Badge extends StatelessWidget {
  const _Badge(
    this.label, {
    super.key,
    this.background,
    this.foreground,
    this.border = Colors.transparent,
  });

  /// The web's `bg-<color>/10`, `/20` on a dark page.
  _Badge.tinted(String label, Color color, Brightness brightness, {Key? key})
    : this(
        label,
        key: key,
        background: color.withValues(
          alpha: brightness == Brightness.dark ? 0.2 : 0.1,
        ),
        foreground: color,
      );

  final String label;
  final Color? background;
  final Color? foreground;
  final Color border;

  @override
  Widget build(BuildContext context) => DecoratedBox(
    decoration: BoxDecoration(
      color: background,
      border: Border.all(color: border),
    ),
    child: Padding(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
      child: Text(
        label,
        style: Theme.of(context).textTheme.labelSmall!.copyWith(
          color: foreground ?? Theme.of(context).colorScheme.onSurface,
        ),
      ),
    ),
  );
}

/// The status, expiry and other marks of a roll, in the web's badge colors.
class RollBadges extends StatelessWidget {
  const RollBadges({super.key, required this.roll, required this.today});

  final FilmRoll roll;
  final DateTime today;

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final status = theme.extension<StatusColors>()!;
    final label = text.rollStatus(roll.status);
    _Badge tinted(String label, Color color, {Key? key}) =>
        _Badge.tinted(label, color, theme.brightness, key: key);
    _Badge outline(String label) =>
        _Badge(label, border: colors.outlineVariant);
    return Wrap(
      spacing: 8,
      runSpacing: 4,
      children: [
        switch (roll.status) {
          'loaded' => _Badge(
            label,
            background: colors.primary,
            foreground: colors.onPrimary,
          ),
          'exposed' => tinted(label, status.warning),
          'sentToLab' => tinted(label, status.info),
          'developed' => tinted(label, status.success),
          'discarded' => tinted(label, colors.error),
          _ => _Badge(
            label,
            background: colors.secondary,
            foreground: colors.onSecondary,
          ),
        },
        ...switch (roll.expiryStatus(today)) {
          ExpiryStatus.expired => [
            tinted(
              text.expired,
              colors.error,
              key: const Key('expiry-expired'),
            ),
          ],
          ExpiryStatus.expiresSoon => [
            tinted(
              text.expiresSoon,
              status.warning,
              key: const Key('expiry-expiresSoon'),
            ),
          ],
          null => const <Widget>[],
        },
        if (roll.scans.isNotEmpty) outline(text.digitized),
        if (roll.stockArchived) outline(text.stockArchived),
      ],
    );
  }
}

void openRoll(BuildContext context, RollsViewModel rolls, String id) =>
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => RollScreen(rolls: rolls, id: id),
      ),
    );

/// One roll in a list, opening its details.
class RollRow extends StatelessWidget {
  const RollRow({super.key, required this.rolls, required this.roll});

  final RollsViewModel rolls;
  final FilmRoll roll;

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    return ListTile(
      key: Key('roll-${roll.id}'),
      title: Text(rollTitle(text, roll)),
      subtitle: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text([roll.shortId, ?roll.expiryLabel].join(' · ')),
          Text(
            [
              roll.loading?.cameraTitle ?? text.cameraNotRecorded,
              developedBy(text, roll) ?? text.labNotRecorded,
            ].join(' · '),
          ),
          const SizedBox(height: 4),
          RollBadges(roll: roll, today: rolls.today),
        ],
      ),
      onTap: () => openRoll(context, rolls, roll.id),
    );
  }
}

/// In place of the rolls while none are read: loading, or failed with a retry.
class RollsUnread extends StatelessWidget {
  const RollsUnread({super.key, required this.rolls});

  final RollsViewModel rolls;

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    return Center(
      child: rolls.fetching
          ? const CircularProgressIndicator(key: Key('rolls-loading'))
          : Column(
              key: const Key('rolls-failed'),
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(text.rollsFailed, textAlign: TextAlign.center),
                const SizedBox(height: 16),
                FilledButton(
                  key: const Key('retry'),
                  onPressed: rolls.load,
                  child: Text(text.retry),
                ),
              ],
            ),
    );
  }
}

/// Pull to refresh, on Home, the list and one roll.
class RollsRefresh extends StatelessWidget {
  const RollsRefresh({super.key, required this.rolls, required this.child});

  final RollsViewModel rolls;

  /// Must always scroll, so that it can be pulled when short.
  final Widget child;

  @override
  Widget build(BuildContext context) => RefreshIndicator(
    onRefresh: () async {
      final messenger = ScaffoldMessenger.of(context);
      final message = AppLocalizations.of(context).rollsFailed;
      if (await rolls.load()) return;
      // A read that failed with nothing to show says so on the screen itself.
      if (rolls.all == null) return;
      messenger.showSnackBar(
        SnackBar(key: const Key('refresh-failed'), content: Text(message)),
      );
    },
    child: child,
  );
}
