import 'package:material_ui/material_ui.dart';

import 'package:rollbound/ui/core/design/empty_state.dart';
import 'package:rollbound/ui/core/design/shell.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';

class UnreachableScreen extends StatelessWidget {
  const UnreachableScreen({super.key, required this.onRetry});

  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    return Scaffold(
      body: PageBody(
        child: Center(
          child: EmptyState(
            icon: Icons.cloud_off_outlined,
            title: text.noConnection,
            // Only reached when there is no saved logbook to open.
            description: text.needsConnection,
            action: FilledButton(
              key: const Key('retry'),
              onPressed: onRetry,
              child: Text(text.retry),
            ),
          ),
        ),
      ),
    );
  }
}
