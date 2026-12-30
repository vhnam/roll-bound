import 'package:material_ui/material_ui.dart';

import 'package:rollbound/features/film_rolls/film_roll.dart';
import 'package:rollbound/features/film_rolls/film_rolls.dart';
import 'package:rollbound/features/film_rolls/roll_screen.dart';
import 'package:rollbound/features/film_rolls/roll_widgets.dart';
import 'package:rollbound/shared/l10n/app_localizations.dart';
import 'package:rollbound/shared/session/session.dart';

/// Every roll, in status tabs, with a search.
class RollsScreen extends StatefulWidget {
  const RollsScreen({
    super.key,
    required this.session,
    required this.now,
    required this.account,
  });

  final Session session;
  final DateTime Function() now;

  /// The Account screen, which another feature owns.
  final WidgetBuilder account;

  @override
  State<RollsScreen> createState() => _RollsScreenState();
}

class _RollsScreenState extends State<RollsScreen> {
  late final _rolls = FilmRolls(widget.session);
  final _search = TextEditingController();

  @override
  void initState() {
    super.initState();
    _rolls.load();
  }

  @override
  void dispose() {
    _rolls.dispose();
    _search.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    final tabs = [...rollStatuses, 'all'];
    return DefaultTabController(
      length: tabs.length,
      child: ListenableBuilder(
        listenable: Listenable.merge([_rolls, _search]),
        builder: (context, _) {
          final all = _rolls.all;
          List<FilmRoll> inTab(String tab) => [
            for (final roll in all ?? const <FilmRoll>[])
              if (tab == 'all' || roll.status == tab) roll,
          ];
          return Scaffold(
            appBar: AppBar(
              title: Text(text.rolls),
              actions: [
                IconButton(
                  key: const Key('account'),
                  tooltip: text.account,
                  icon: const Icon(Icons.account_circle_outlined),
                  onPressed: () => Navigator.of(context)
                      .push(MaterialPageRoute<void>(builder: widget.account)),
                ),
              ],
              bottom: all == null
                  ? null
                  : TabBar(
                      isScrollable: true,
                      tabAlignment: TabAlignment.start,
                      labelColor: Theme.of(context).colorScheme.onSurface,
                      tabs: [
                        for (final tab in tabs)
                          Tab(
                            key: Key('tab-$tab'),
                            child: Row(
                              children: [
                                Text(switch (tab) {
                                  'inStock' => text.available,
                                  'all' => text.allRolls,
                                  _ => text.rollStatus(tab),
                                }),
                                const SizedBox(width: 6),
                                Text(
                                  '${inTab(tab).length}',
                                  key: Key('count-$tab'),
                                ),
                              ],
                            ),
                          ),
                      ],
                    ),
            ),
            body: SafeArea(
              child: Column(
                children: [
                  if (widget.session.restored)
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
                        ? _unread(text)
                        : Column(
                            children: [
                              _searchField(text),
                              Expanded(
                                child: TabBarView(
                                  children: [
                                    for (final tab in tabs)
                                      _list(text, all, tab, inTab(tab)),
                                  ],
                                ),
                              ),
                            ],
                          ),
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _unread(AppLocalizations text) => Center(
    child: _rolls.loading
        ? const CircularProgressIndicator(key: Key('rolls-loading'))
        : Column(
            key: const Key('rolls-failed'),
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(text.rollsFailed, textAlign: TextAlign.center),
              const SizedBox(height: 16),
              FilledButton(
                key: const Key('retry'),
                onPressed: _rolls.load,
                child: Text(text.retry),
              ),
            ],
          ),
  );

  Widget _searchField(AppLocalizations text) => Padding(
    padding: const EdgeInsets.fromLTRB(16, 12, 16, 4),
    child: TextField(
      key: const Key('search'),
      controller: _search,
      textInputAction: TextInputAction.search,
      autocorrect: false,
      decoration: InputDecoration(
        hintText: text.searchRolls,
        prefixIcon: const Icon(Icons.search),
        suffixIcon: _search.text.isEmpty
            ? null
            : IconButton(
                tooltip: text.clearSearch,
                icon: const Icon(Icons.close),
                onPressed: _search.clear,
              ),
      ),
    ),
  );

  Widget _list(
    AppLocalizations text,
    List<FilmRoll> all,
    String tab,
    List<FilmRoll> inTab,
  ) {
    final rows = [
      for (final roll in inTab)
        if (roll.matches(_search.text)) roll,
    ];
    return RollsRefresh(
      rolls: _rolls,
      child: ListView.separated(
        key: Key('rolls-$tab'),
        physics: const AlwaysScrollableScrollPhysics(),
        itemCount: rows.isEmpty ? 1 : rows.length,
        separatorBuilder: (_, _) => const Divider(height: 1),
        itemBuilder: (context, index) {
          if (rows.isEmpty) {
            return Padding(
              key: Key(all.isEmpty ? 'rolls-empty' : 'rolls-none'),
              padding: const EdgeInsets.all(32),
              child: Text(
                _search.text.trim().isEmpty && tab == 'inStock'
                    ? text.noStock
                    : text.noRollsFound,
                textAlign: TextAlign.center,
              ),
            );
          }
          return _row(text, rows[index]);
        },
      ),
    );
  }

  Widget _row(AppLocalizations text, FilmRoll roll) => ListTile(
    key: Key('roll-${roll.id}'),
    title: Text(rollTitle(text, roll)),
    subtitle: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text([roll.shortId, ?roll.expiryLabel].join(' · ')),
        Text(
          [
            roll.loading?.cameraTitle ?? text.cameraNotRecorded,
            roll.selfDeveloped
                ? text.selfDeveloped
                : roll.developmentLabName ?? text.labNotRecorded,
          ].join(' · '),
        ),
        const SizedBox(height: 4),
        RollBadges(roll: roll, today: widget.now()),
      ],
    ),
    onTap: () => Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) =>
            RollScreen(rolls: _rolls, id: roll.id, today: widget.now()),
      ),
    ),
  );
}
