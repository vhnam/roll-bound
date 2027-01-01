import 'package:material_ui/material_ui.dart';

import 'package:rollbound/ui/core/design/shell.dart';
import 'package:rollbound/ui/core/design/empty_state.dart';
import 'package:rollbound/ui/core/design/notice.dart';
import 'package:rollbound/ui/core/design/section.dart';
import 'package:rollbound/ui/core/design/tokens.dart';
import 'package:rollbound/domain/models/film_roll.dart';
import 'package:rollbound/domain/models/roll_action.dart';
import 'package:rollbound/ui/core/format.dart';
import 'package:rollbound/ui/features/film_rolls/view_models/rolls_view_model.dart';
import 'package:rollbound/ui/features/film_rolls/views/expiring_screen.dart';
import 'package:rollbound/ui/features/film_rolls/views/roll_widgets.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';

/// What is in a camera, what is at a lab and what to shoot first.
class HomeScreen extends StatelessWidget {
  const HomeScreen({
    super.key,
    required this.rolls,
    required this.menuButton,
    required this.onOpenStatus,
  });

  final RollsViewModel rolls;
  final Widget menuButton;

  /// Shows the Film rolls tab of a status.
  final void Function(String status) onOpenStatus;

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    return ListenableBuilder(
      listenable: rolls,
      builder: (context, _) {
        final all = rolls.all;
        return Scaffold(
          appBar: BrandAppBar(leading: menuButton),
          body: SafeArea(
            child: Column(
              children: [
                PageTitle(text.home),
                if (rolls.restored)
                  Padding(
                    key: const Key('restored'),
                    padding: const EdgeInsets.fromLTRB(
                      Space.lg,
                      Space.sm,
                      Space.lg,
                      0,
                    ),
                    child: Notice(child: Text(text.restored)),
                  ),
                SavedCopyNotice(rolls: rolls),
                Expanded(
                  child: all == null
                      ? RollsUnread(rolls: rolls)
                      : RollsRefresh(
                          rolls: rolls,
                          child: ListView(
                            key: const Key('home'),
                            physics: const AlwaysScrollableScrollPhysics(),
                            padding: const EdgeInsets.all(Space.lg),
                            children: _sections(context, text, all),
                          ),
                        ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  List<Widget> _sections(
    BuildContext context,
    AppLocalizations text,
    List<FilmRoll> all,
  ) {
    final attention = rolls.attention;
    final sections = [
      if (attention.isNotEmpty)
        Section(
          key: const Key('attention'),
          title: text.needsAttention,
          divided: true,
          children: [
            for (final change in attention)
              ListTile(
                title: Text(_changeTitle(text, change)),
                subtitle: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    if (change.action case final action?)
                      Text(actionLabel(text, action)),
                    if (change.added != null) Text(text.addRolls),
                    Text(
                      change.added != null &&
                              change.problem == ActionProblem.unconfirmed
                          ? text.addUncertain
                          : attentionReason(text, change.problem),
                    ),
                  ],
                ),
                onTap: () => openRoll(context, rolls, change.rollIds.first),
              ),
          ],
        ),
      if (rolls.ownsCamera == false)
        Notice(key: const Key('no-camera'), child: Text(text.noCamera)),
      if (all.isEmpty)
        EmptyState(
          key: const Key('home-empty'),
          icon: Icons.camera_roll_outlined,
          title: text.noRollsYet,
        )
      else
        _counts(context, text),
      ?_rolls(
        context,
        text,
        title: text.rollStatus('loaded'),
        rows: rolls.inTab('loaded'),
        details: (roll) => [
          Text(roll.loading?.cameraTitle ?? text.cameraNotRecorded),
          Text(
            roll.shootingIso == null
                ? text.shootingIsoNotRecorded
                : text.shootingIsoValue('${roll.shootingIso}'),
          ),
        ],
      ),
      ?_rolls(
        context,
        text,
        title: text.rollStatus('sentToLab'),
        rows: rolls.inTab('sentToLab'),
        details: (roll) {
          final days = roll.daysSinceSubmission(rolls.today);
          return [
            Text(developedBy(text, roll) ?? text.labNotRecorded),
            if (roll.submissionDate == null)
              Text(text.submissionDateNotRecorded),
            if (days != null)
              Text(text.daysAtLab(days), key: const Key('days-at-lab')),
          ];
        },
      ),
      ?_expiring(context, text, all),
    ];
    return [
      for (final section in sections)
        Padding(
          padding: const EdgeInsets.only(bottom: Space.lg),
          child: section,
        ),
    ];
  }

  /// The roll of a change that needs attention, or what an add that was not
  /// sent would add.
  String _changeTitle(AppLocalizations text, AttentionChange change) {
    final id = change.rollIds.first;
    if (rolls.roll(id) case final roll?) {
      return '${rollTitle(text, roll)} · ${roll.shortId ?? text.shortIdPending}';
    }
    final add = rolls.attention
        .where((other) => other.added != null && other.rollIds.contains(id))
        .firstOrNull;
    if (add?.added case final added?) {
      return '${add!.titles[added.filmStockId]} · '
          '${formatLabel(text, added.format)}';
    }
    return text.rollGone;
  }

  /// The web's row of counts, two to a row on a phone.
  Widget _counts(BuildContext context, AppLocalizations text) {
    final theme = Theme.of(context);
    final line = BorderSide(color: theme.colorScheme.outlineVariant);
    Widget count(String status) => Expanded(
      // The web divides its counts with lines.
      child: DecoratedBox(
        decoration: BoxDecoration(
          border: Border(right: line, bottom: line),
        ),
        child: InkWell(
          key: Key('home-count-$status'),
          onTap: () => onOpenStatus(status),
          child: Padding(
            padding: const EdgeInsets.all(Space.lg),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: Space.xs,
              children: [
                Text(
                  status == 'developed'
                      ? text.completed
                      : text.rollStatus(status),
                  style: theme.textTheme.bodySmall,
                ),
                Text(
                  '${rolls.inTab(status).length}',
                  style: theme.textTheme.titleLarge,
                ),
              ],
            ),
          ),
        ),
      ),
    );
    return Card(
      clipBehavior: Clip.antiAlias,
      child: Material(
        type: MaterialType.transparency,
        child: Column(
          children: [
            for (var i = 0; i < _counted.length; i += 2)
              Row(
                children: [
                  for (final status in _counted.skip(i).take(2)) count(status),
                ],
              ),
          ],
        ),
      ),
    );
  }

  /// The statuses that can still need the photographer, then the finished rolls.
  static const _counted = [
    'inStock',
    'loaded',
    'exposed',
    'sentToLab',
    'developed',
  ];

  Widget? _expiring(
    BuildContext context,
    AppLocalizations text,
    List<FilmRoll> all,
  ) {
    final groups = expiringSoon(all, rolls.today);
    if (groups.isEmpty) return null;
    return Section(
      title: text.shootFirst,
      divided: true,
      children: [
        for (final group in groups)
          ListTile(
            key: Key(
              'expiring-${group.first.filmStockId}-${group.first.format}',
            ),
            title: Text(rollTitle(text, group.first)),
            subtitle: Text(
              text.expiringGroup(group.length, group.first.expiryLabel!),
            ),
            onTap: () => Navigator.of(context).push(
              MaterialPageRoute<void>(
                builder: (_) => ExpiringScreen(
                  rolls: rolls,
                  filmStockId: group.first.filmStockId,
                  format: group.first.format,
                ),
              ),
            ),
          ),
      ],
    );
  }

  /// A titled card of rolls, each opening its details; null for no rolls.
  Widget? _rolls(
    BuildContext context,
    AppLocalizations text, {
    required String title,
    required List<FilmRoll> rows,
    required List<Widget> Function(FilmRoll) details,
  }) => rows.isEmpty
      ? null
      : Section(
          title: title,
          divided: true,
          children: [
            for (final roll in rows)
              ListTile(
                key: Key('home-roll-${roll.id}'),
                title: Text(rollTitle(text, roll)),
                subtitle: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(roll.shortId ?? text.shortIdPending),
                    ...details(roll),
                  ],
                ),
                onTap: () => openRoll(context, rolls, roll.id),
              ),
          ],
        );
}
