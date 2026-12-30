import 'package:material_ui/material_ui.dart';

import 'package:rollbound/ui/core/design/labeled.dart';
import 'package:rollbound/domain/models/film_roll.dart';
import 'package:rollbound/ui/features/film_rolls/view_models/rolls_view_model.dart';
import 'package:rollbound/ui/features/film_rolls/views/add_rolls_screen.dart';
import 'package:rollbound/ui/features/film_rolls/views/roll_widgets.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';

/// The tabs of the Film rolls screen, in order.
const rollTabs = [...rollStatuses, 'all'];

/// Every roll, in status tabs, with a search. The tab controller is above it,
/// so that Home can open a tab.
class RollsScreen extends StatelessWidget {
  const RollsScreen({
    super.key,
    required this.rolls,
    required this.search,
    required this.accountButton,
  });

  final RollsViewModel rolls;

  /// Writes the view model's search; the owner clears it to open a tab.
  final TextEditingController search;
  final Widget accountButton;

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    return ListenableBuilder(
      listenable: rolls,
      builder: (context, _) {
        final all = rolls.all;
        return Scaffold(
          appBar: AppBar(
            title: Text(text.rolls),
            actions: [accountButton],
            bottom: all == null
                ? null
                : TabBar(
                    isScrollable: true,
                    tabAlignment: TabAlignment.start,
                    labelColor: Theme.of(context).colorScheme.onSurface,
                    tabs: [
                      for (final tab in rollTabs)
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
                                '${rolls.inTab(tab).length}',
                                key: Key('count-$tab'),
                              ),
                            ],
                          ),
                        ),
                    ],
                  ),
          ),
          floatingActionButton: all == null
              ? null
              : FloatingActionButton.extended(
                  key: const Key('add-rolls'),
                  icon: const Icon(Icons.add),
                  label: Text(text.addRolls),
                  onPressed: () => Navigator.of(context).push(
                    MaterialPageRoute<void>(
                      builder: (_) => AddRollsScreen(rolls: rolls),
                    ),
                  ),
                ),
          body: SafeArea(
            child: all == null
                ? RollsUnread(rolls: rolls)
                : Column(
                    children: [
                      _searchField(text),
                      Expanded(
                        child: TabBarView(
                          children: [
                            for (final tab in rollTabs) _list(text, all, tab),
                          ],
                        ),
                      ),
                    ],
                  ),
          ),
        );
      },
    );
  }

  Widget _searchField(AppLocalizations text) => Padding(
    padding: const EdgeInsets.fromLTRB(16, 12, 16, 4),
    child: FieldText(
      child: TextField(
        key: const Key('search'),
        controller: search,
        textInputAction: TextInputAction.search,
        autocorrect: false,
        decoration: InputDecoration(
          hintText: text.searchRolls,
          prefixIcon: const Icon(Icons.search),
          suffixIcon: rolls.search.isEmpty
              ? null
              : IconButton(
                  tooltip: text.clearSearch,
                  icon: const Icon(Icons.close),
                  onPressed: search.clear,
                ),
        ),
      ),
    ),
  );

  Widget _list(AppLocalizations text, List<FilmRoll> all, String tab) {
    final rows = rolls.matchesInTab(tab);
    return RollsRefresh(
      rolls: rolls,
      child: ListView.separated(
        key: Key('rolls-$tab'),
        physics: const AlwaysScrollableScrollPhysics(),
        // The last roll scrolls clear of Add rolls.
        padding: const EdgeInsets.only(bottom: 88),
        itemCount: rows.isEmpty ? 1 : rows.length,
        separatorBuilder: (_, _) => const Divider(height: 1),
        itemBuilder: (context, index) {
          if (rows.isEmpty) {
            return Padding(
              key: Key(all.isEmpty ? 'rolls-empty' : 'rolls-none'),
              padding: const EdgeInsets.all(32),
              child: Text(
                rolls.search.trim().isEmpty && tab == 'inStock'
                    ? text.noStock
                    : text.noRollsFound,
                textAlign: TextAlign.center,
              ),
            );
          }
          return RollRow(rolls: rolls, roll: rows[index]);
        },
      ),
    );
  }
}
