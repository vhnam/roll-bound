import 'package:material_ui/material_ui.dart';

import 'package:rollbound/domain/models/film_roll.dart';
import 'package:rollbound/ui/features/film_rolls/view_models/rolls_view_model.dart';
import 'package:rollbound/ui/features/film_rolls/views/expiring_screen.dart';
import 'package:rollbound/ui/features/film_rolls/views/roll_widgets.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';

/// What is in a camera, what is at a lab and what to shoot first.
class HomeScreen extends StatelessWidget {
  const HomeScreen({
    super.key,
    required this.rolls,
    required this.accountButton,
    required this.onOpenStatus,
  });

  final RollsViewModel rolls;
  final Widget accountButton;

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
          appBar: AppBar(title: Text(text.home), actions: [accountButton]),
          body: SafeArea(
            child: Column(
              children: [
                if (rolls.restored)
                  Padding(
                    padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
                    child: Card(
                      key: const Key('restored'),
                      child: Padding(
                        padding: const EdgeInsets.all(16),
                        child: Text(text.restored),
                      ),
                    ),
                  ),
                Expanded(
                  child: all == null
                      ? RollsUnread(rolls: rolls)
                      : RollsRefresh(
                          rolls: rolls,
                          child: ListView(
                            key: const Key('home'),
                            physics: const AlwaysScrollableScrollPhysics(),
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
  ) => [
    if (rolls.ownsCamera == false)
      Padding(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
        child: Card(
          key: const Key('no-camera'),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Text(text.noCamera),
          ),
        ),
      ),
    if (all.isEmpty)
      Padding(
        key: const Key('home-empty'),
        padding: const EdgeInsets.all(32),
        child: Text(text.noRollsYet, textAlign: TextAlign.center),
      )
    else
      for (final status in _counted)
        ListTile(
          key: Key('home-count-$status'),
          title: Text(
            status == 'developed' ? text.completed : text.rollStatus(status),
          ),
          trailing: Text(
            '${rolls.inTab(status).length}',
            style: Theme.of(context).textTheme.titleMedium,
          ),
          onTap: () => onOpenStatus(status),
        ),
    ..._rolls(
      context,
      text,
      title: text.rollStatus('loaded'),
      rows: [
        for (final roll in all)
          if (roll.status == 'loaded') roll,
      ],
      details: (roll) => [
        Text(roll.loading?.cameraTitle ?? text.cameraNotRecorded),
        Text(
          roll.shootingIso == null
              ? text.shootingIsoNotRecorded
              : text.shootingIsoValue('${roll.shootingIso}'),
        ),
      ],
    ),
    ..._rolls(
      context,
      text,
      title: text.rollStatus('sentToLab'),
      rows: [
        for (final roll in all)
          if (roll.status == 'sentToLab') roll,
      ],
      details: (roll) {
        final days = roll.daysSinceSubmission(rolls.today);
        return [
          Text(developedBy(text, roll) ?? text.labNotRecorded),
          if (roll.submissionDate == null) Text(text.submissionDateNotRecorded),
          if (days != null)
            Text(text.daysAtLab(days), key: const Key('days-at-lab')),
        ];
      },
    ),
    ..._expiring(context, text, all),
  ];

  /// The statuses that can still need the photographer, then the finished rolls.
  static const _counted = [
    'inStock',
    'loaded',
    'exposed',
    'sentToLab',
    'developed',
  ];

  List<Widget> _expiring(
    BuildContext context,
    AppLocalizations text,
    List<FilmRoll> all,
  ) {
    final groups = expiringSoon(all, rolls.today);
    return [
      if (groups.isNotEmpty) _Heading(text.shootFirst),
      for (final group in groups)
        ListTile(
          key: Key('expiring-${group.first.filmStockId}-${group.first.format}'),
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
    ];
  }

  /// A heading and its rolls, each opening its details; nothing for no rolls.
  List<Widget> _rolls(
    BuildContext context,
    AppLocalizations text, {
    required String title,
    required List<FilmRoll> rows,
    required List<Widget> Function(FilmRoll) details,
  }) => [
    if (rows.isNotEmpty) _Heading(title),
    for (final roll in rows)
      ListTile(
        key: Key('home-roll-${roll.id}'),
        title: Text(rollTitle(text, roll)),
        subtitle: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [Text(roll.shortId), ...details(roll)],
        ),
        onTap: () => openRoll(context, rolls, roll.id),
      ),
  ];
}

class _Heading extends StatelessWidget {
  const _Heading(this.title);

  final String title;

  @override
  Widget build(BuildContext context) => Semantics(
    header: true,
    child: Padding(
      padding: const EdgeInsets.fromLTRB(16, 24, 16, 4),
      child: Text(title, style: Theme.of(context).textTheme.titleMedium),
    ),
  );
}
