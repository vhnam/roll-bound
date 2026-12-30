import 'package:material_ui/material_ui.dart';

import 'package:rollbound/ui/core/l10n/app_localizations.dart';

class AccountScreen extends StatelessWidget {
  const AccountScreen({
    super.key,
    required this.email,
    required this.onSignOut,
  });

  final String email;
  final VoidCallback onSignOut;

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    return Scaffold(
      appBar: AppBar(title: Text(text.account)),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(24),
          children: [
            Text(email, key: const Key('account-email')),
            const SizedBox(height: 24),
            OutlinedButton(
              key: const Key('sign-out'),
              onPressed: onSignOut,
              child: Text(text.signOut),
            ),
          ],
        ),
      ),
    );
  }
}
