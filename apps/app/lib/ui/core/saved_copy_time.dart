import 'package:material_ui/material_ui.dart';

import 'package:rollbound/ui/core/design/notice.dart';
import 'package:rollbound/ui/core/design/tokens.dart';
import 'package:rollbound/ui/core/format.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';

/// Over data that is the phone's copy: that it is, and when it was read. Nothing
/// when [readAt] is null.
class SavedCopyTime extends StatelessWidget {
  const SavedCopyTime(this.readAt, {super.key});

  final DateTime? readAt;

  @override
  Widget build(BuildContext context) {
    final time = readAt;
    if (time == null) return const SizedBox.shrink();
    final locale = Localizations.localeOf(context).languageCode;
    return Padding(
      key: const Key('saved-copy'),
      padding: const EdgeInsets.fromLTRB(Space.lg, Space.sm, Space.lg, 0),
      child: Notice(
        child: Text(
          AppLocalizations.of(context).savedCopy(formatTime(time, locale)),
        ),
      ),
    );
  }
}
