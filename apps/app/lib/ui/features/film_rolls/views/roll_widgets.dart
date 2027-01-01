import 'package:material_ui/material_ui.dart';

import 'package:rollbound/data/repositories/saved_copy.dart';
import 'package:rollbound/ui/core/format.dart';
import 'package:rollbound/ui/core/saved_copy_time.dart';
import 'package:rollbound/ui/core/design/empty_state.dart';
import 'package:rollbound/ui/core/design/notice.dart';
import 'package:rollbound/domain/models/film_roll.dart';
import 'package:rollbound/domain/models/roll_action.dart';
import 'package:rollbound/ui/features/film_rolls/view_models/rolls_view_model.dart';
import 'package:rollbound/ui/features/film_rolls/views/roll_screen.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';
import 'package:rollbound/ui/core/design/app_badge.dart';
import 'package:rollbound/ui/core/design/tokens.dart';

String stockTitle(
  AppLocalizations text,
  String brand,
  String name,
  String format,
) => '$brand $name · ${formatLabel(text, format)}';

String rollTitle(AppLocalizations text, FilmRoll roll) =>
    stockTitle(text, roll.stockBrand, roll.stockName, roll.format);

String actionLabel(AppLocalizations text, RollAction action) =>
    switch (action) {
      RollAction.load => text.loadRoll,
      RollAction.unload => text.unloadRoll,
      RollAction.sendToLab => text.sendToLab,
      RollAction.markDeveloped => text.markDeveloped,
      RollAction.addScan => text.addScan,
      RollAction.discard => text.discardRoll,
      RollAction.returnToStock => text.returnToStock,
    };

/// The short ID, or that it is assigned when the roll is sent.
String shortIdLabel(AppLocalizations text, FilmRoll roll) =>
    roll.shortId ?? text.shortIdPending;

/// The roll of a change, as [roll] shows it, or what an add that was not sent
/// would add.
String changeTitle(
  AppLocalizations text,
  RollsViewModel rolls,
  KeptChange change,
  FilmRoll? roll,
) {
  if (roll != null) {
    return '${rollTitle(text, roll)} · ${shortIdLabel(text, roll)}';
  }
  final id = change.rollIds.first;
  final add = rolls.attention
      .where((other) => other.added != null && other.rollIds.contains(id))
      .firstOrNull;
  if (add?.added case final added?) {
    return '${add!.titles[added.filmStockId]} · '
        '${formatLabel(text, added.format)}';
  }
  return change.neverAdded ? text.rollNeverAdded : text.rollGone;
}

/// Why a kept change is not sent.
String attentionReason(AppLocalizations text, KeptChange change) =>
    switch (change.problem) {
      ActionProblem.unconfirmed when change.added != null => text.addUncertain,
      ActionProblem.changed => text.rollChanged,
      ActionProblem.unconfirmed => text.changeUncertain,
      ActionProblem.badAnswer => text.changeBadAnswer,
      ActionProblem.cameraInUse => text.cameraInUse,
      ActionProblem.notAllowed => text.actionNotAllowed,
      ActionProblem.invalid => text.changeInvalid,
      ActionProblem.forbidden => text.actionForbidden,
      ActionProblem.earlierPending => text.changeHeldReason,
      ActionProblem.alreadyAdded => text.alreadyAdded,
      _ => text.changeRefused,
    };

/// Who developed the roll: the photographer or a lab; null when not recorded.
String? developedBy(AppLocalizations text, FilmRoll roll) =>
    roll.selfDeveloped ? text.selfDeveloped : roll.developmentLabName;

/// The status, expiry and other marks of a roll, in the web's badge colors.
class RollBadges extends StatelessWidget {
  const RollBadges({
    super.key,
    required this.roll,
    required this.today,
    this.pending = false,
    this.attention = false,
  });

  /// A change of the roll is not yet sent.
  final bool pending;

  /// A change of the roll was not recorded.
  final bool attention;

  final FilmRoll roll;
  final DateTime today;

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    return Wrap(
      spacing: Space.sm,
      runSpacing: Space.xs,
      children: [
        AppBadge(
          text.rollStatus(roll.status),
          tone: switch (roll.status) {
            'loaded' => BadgeTone.primary,
            'exposed' => BadgeTone.warning,
            'sentToLab' => BadgeTone.info,
            'developed' => BadgeTone.success,
            'discarded' => BadgeTone.destructive,
            _ => BadgeTone.secondary,
          },
        ),
        if (attention)
          AppBadge(
            text.needsAttention,
            key: const Key('attention-roll'),
            tone: BadgeTone.destructive,
          ),
        if (pending)
          AppBadge(
            text.notSent,
            key: const Key('pending-roll'),
            tone: BadgeTone.warning,
          ),
        ...switch (roll.expiryStatus(today)) {
          ExpiryStatus.expired => [
            AppBadge(
              text.expired,
              key: const Key('expiry-expired'),
              tone: BadgeTone.destructive,
            ),
          ],
          ExpiryStatus.expiresSoon => [
            AppBadge(
              text.expiresSoon,
              key: const Key('expiry-expiresSoon'),
              tone: BadgeTone.warning,
            ),
          ],
          null => const <Widget>[],
        },
        if (roll.scans.isNotEmpty)
          AppBadge(text.digitized, tone: BadgeTone.outline),
        if (roll.stockArchived)
          AppBadge(text.stockArchived, tone: BadgeTone.outline),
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
          Text([shortIdLabel(text, roll), ?roll.expiryLabel].join(' · ')),
          Text(
            [
              roll.loading?.cameraTitle ?? text.cameraNotRecorded,
              developedBy(text, roll) ?? text.labNotRecorded,
            ].join(' · '),
          ),
          const SizedBox(height: Space.xs),
          RollBadges(
            roll: roll,
            today: rolls.today,
            pending: rolls.pendingRolls.contains(roll.id),
            attention: rolls.attention.any(
              (change) => change.rollIds.contains(roll.id),
            ),
          ),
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
          : EmptyState(
              key: const Key('rolls-failed'),
              icon: Icons.cloud_off_outlined,
              title: text.rollsFailed,
              // Nothing to show also means nothing is kept on the phone.
              description: text.needsConnection,
              action: FilledButton(
                key: const Key('retry'),
                onPressed: rolls.load,
                child: Text(text.retry),
              ),
            ),
    );
  }
}

/// Over the rolls: that they are the phone's copy, the changes not yet sent, and
/// which lists of the forms this phone has never read.
class SavedCopyNotice extends StatelessWidget {
  const SavedCopyNotice({super.key, required this.rolls});

  final RollsViewModel rolls;

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    final missing = [
      for (final name in rolls.missingChoices)
        switch (name) {
          Collection.cameras => text.cameras,
          Collection.lenses => text.lenses,
          Collection.stocks => text.filmStocks,
          Collection.labs => text.labs,
          Collection.scanners => text.scanners,
          Collection.rolls => text.rolls,
        },
    ];
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        SavedCopyTime(rolls.savedCopyReadAt),
        if (rolls.pendingUnreadable)
          Padding(
            key: const Key('pending-unreadable'),
            padding: const EdgeInsets.fromLTRB(Space.lg, Space.sm, Space.lg, 0),
            child: Notice(error: true, child: Text(text.pendingUnreadable)),
          ),
        if (rolls.pendingCount > 0)
          Padding(
            key: const Key('pending-count'),
            padding: const EdgeInsets.fromLTRB(Space.lg, Space.sm, Space.lg, 0),
            child: Notice(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(text.pendingCount(rolls.pendingCount)),
                  TextButton(
                    key: const Key('send-now'),
                    onPressed: rolls.fetching ? null : rolls.load,
                    child: Text(text.sendNow),
                  ),
                ],
              ),
            ),
          ),
        if (rolls.all != null && missing.isNotEmpty)
          Padding(
            key: const Key('missing-choices'),
            padding: const EdgeInsets.fromLTRB(Space.lg, Space.sm, Space.lg, 0),
            child: Notice(child: Text(text.missingChoices(missing.join(', ')))),
          ),
      ],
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
