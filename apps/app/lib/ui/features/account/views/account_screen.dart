import 'package:material_ui/material_ui.dart';

import 'package:rollbound/ui/core/l10n/app_localizations.dart';

// Each language under its own name, in every language of the app.
const _languageNames = {'en': 'English', 'vi': 'Tiếng Việt'};

class AccountScreen extends StatefulWidget {
  const AccountScreen({
    super.key,
    required this.email,
    required this.onLanguage,
    required this.onSignOut,
  });

  final String email;

  /// Saves the language. False when it could not.
  final Future<bool> Function(String) onLanguage;
  final VoidCallback onSignOut;

  @override
  State<AccountScreen> createState() => _AccountScreenState();
}

class _AccountScreenState extends State<AccountScreen> {
  String? _saving;
  bool _failed = false;

  Future<void> _choose(String language) async {
    setState(() {
      _saving = language;
      _failed = false;
    });
    final saved = await widget.onLanguage(language);
    if (!mounted) return;
    setState(() {
      _saving = null;
      _failed = !saved;
    });
  }

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    final theme = Theme.of(context);
    return Scaffold(
      appBar: AppBar(title: Text(text.account)),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(24),
          children: [
            Text(widget.email, key: const Key('account-email')),
            const SizedBox(height: 24),
            Semantics(
              header: true,
              child: Text(text.language, style: theme.textTheme.titleSmall),
            ),
            RadioGroup<String>(
              // The one shown, which is the phone's until one is chosen.
              groupValue: Localizations.localeOf(context).languageCode,
              onChanged: (language) => _choose(language!),
              child: Column(
                children: [
                  for (final MapEntry(:key, :value) in _languageNames.entries)
                    RadioListTile<String>(
                      key: Key('language-$key'),
                      value: key,
                      enabled: _saving == null,
                      contentPadding: EdgeInsets.zero,
                      title: Text(value, locale: Locale(key)),
                      secondary: _saving == key
                          ? const SizedBox.square(
                              dimension: 20,
                              child: CircularProgressIndicator(strokeWidth: 2),
                            )
                          : null,
                    ),
                ],
              ),
            ),
            if (_failed)
              Semantics(
                liveRegion: true,
                child: Text(
                  text.languageFailed,
                  key: const Key('language-failed'),
                  style: TextStyle(color: theme.colorScheme.error),
                ),
              ),
            const SizedBox(height: 24),
            OutlinedButton(
              key: const Key('sign-out'),
              onPressed: widget.onSignOut,
              child: Text(text.signOut),
            ),
          ],
        ),
      ),
    );
  }
}
