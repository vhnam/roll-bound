import 'package:material_ui/material_ui.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';

class UnreachableScreen extends StatelessWidget {
  const UnreachableScreen({super.key, required this.onRetry});

  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    return Scaffold(
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(text.noConnection, textAlign: TextAlign.center),
              const SizedBox(height: 16),
              FilledButton(
                key: const Key('retry'),
                onPressed: onRetry,
                child: Text(text.retry),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
