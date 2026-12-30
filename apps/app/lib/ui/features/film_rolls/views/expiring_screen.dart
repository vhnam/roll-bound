import 'package:material_ui/material_ui.dart';

import 'package:rollbound/domain/models/film_roll.dart';
import 'package:rollbound/ui/features/film_rolls/view_models/rolls_view_model.dart';
import 'package:rollbound/ui/features/film_rolls/views/roll_widgets.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';

/// The rolls of one stock and format that expire soon.
class ExpiringScreen extends StatelessWidget {
  const ExpiringScreen({
    super.key,
    required this.rolls,
    required this.filmStockId,
    required this.format,
  });

  final RollsViewModel rolls;
  final String filmStockId, format;

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    return ListenableBuilder(
      listenable: rolls,
      builder: (context, _) {
        final group = expiringSoon(rolls.all ?? const [], rolls.today)
            .where(
              (group) =>
                  group.first.filmStockId == filmStockId &&
                  group.first.format == format,
            )
            .firstOrNull;
        return Scaffold(
          appBar: AppBar(title: Text(text.expiresSoon)),
          body: SafeArea(
            child: RollsRefresh(
              rolls: rolls,
              child: ListView(
                physics: const AlwaysScrollableScrollPhysics(),
                children: [
                  if (group == null)
                    Padding(
                      padding: const EdgeInsets.all(32),
                      child: Text(
                        text.noRollsFound,
                        textAlign: TextAlign.center,
                      ),
                    )
                  else
                    for (final roll in group) RollRow(rolls: rolls, roll: roll),
                ],
              ),
            ),
          ),
        );
      },
    );
  }
}
