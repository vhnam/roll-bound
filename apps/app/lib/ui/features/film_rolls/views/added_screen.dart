import 'package:material_ui/material_ui.dart';

import 'package:rollbound/ui/core/design/notice.dart';
import 'package:rollbound/ui/core/design/shell.dart';
import 'package:rollbound/ui/core/design/tokens.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';
import 'package:rollbound/ui/features/film_rolls/view_models/rolls_view_model.dart';
import 'package:rollbound/ui/features/film_rolls/views/roll_widgets.dart';

/// The rolls just added, so that each short ID can be matched to its roll.
class AddedScreen extends StatelessWidget {
  const AddedScreen({
    super.key,
    required this.rolls,
    required this.ids,
    required this.title,
  });

  final RollsViewModel rolls;
  final List<String> ids;

  /// The stock and format of the rolls.
  final String title;

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    return Scaffold(
      appBar: AppBar(title: Text(text.addRolls)),
      body: PageBody(
        child: ListenableBuilder(
          listenable: rolls,
          builder: (context, _) {
            final added = [for (final id in ids) ?rolls.roll(id)];
            return RollsRefresh(
              rolls: rolls,
              child: ListView(
                key: const Key('rolls-added'),
                physics: const AlwaysScrollableScrollPhysics(),
                children: [
                  Padding(
                    padding: const EdgeInsets.all(Space.lg),
                    child: Semantics(
                      liveRegion: true,
                      child: Text(
                        text.rollsAdded(ids.length, title),
                        style: Theme.of(context).textTheme.titleMedium,
                      ),
                    ),
                  ),
                  if (ids.any(rolls.unsent))
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: Space.lg),
                      child: Notice(
                        key: const Key('saved-on-phone'),
                        child: Text(text.savedOnPhone),
                      ),
                    ),
                  // Added, but not read back: a pull reads them.
                  if (added.length < ids.length)
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: Space.lg),
                      child: Notice(child: Text(text.rollsFailed)),
                    ),
                  for (final roll in added) RollRow(rolls: rolls, roll: roll),
                ],
              ),
            );
          },
        ),
      ),
    );
  }
}
