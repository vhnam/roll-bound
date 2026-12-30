import 'package:material_ui/material_ui.dart';
import 'package:rollbound/shared/l10n/app_localizations.dart';
import 'package:rollbound/shared/session/session.dart';

class UnreachableScreen extends StatelessWidget {
  const UnreachableScreen({super.key, required this.session});

  final Session session;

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
                onPressed: session.refresh,
                child: Text(text.retry),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
