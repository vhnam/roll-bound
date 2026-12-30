import 'package:material_ui/material_ui.dart';

import 'package:rollbound/shared/l10n/app_localizations.dart';
import 'package:rollbound/shared/session/session.dart';

class AccountScreen extends StatelessWidget {
  const AccountScreen({super.key, required this.session});

  final Session session;

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    return Scaffold(
      appBar: AppBar(title: Text(text.account)),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(24),
          children: [
            if (session.restored) ...[
              Card(
                key: const Key('restored'),
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Text(text.restored),
                ),
              ),
              const SizedBox(height: 16),
            ],
            Text(session.email, key: const Key('account-email')),
            const SizedBox(height: 24),
            OutlinedButton(
              key: const Key('sign-out'),
              onPressed: session.signOut,
              child: Text(text.signOut),
            ),
          ],
        ),
      ),
    );
  }
}
