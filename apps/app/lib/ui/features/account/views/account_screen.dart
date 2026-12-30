import 'package:material_ui/material_ui.dart';

import 'package:rollbound/ui/core/design/notice.dart';
import 'package:rollbound/ui/core/design/section.dart';
import 'package:rollbound/ui/core/design/tokens.dart';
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
    // The one shown, which is the phone's until one is chosen.
    final shown = Localizations.localeOf(context).languageCode;
    return Scaffold(
      appBar: AppBar(title: Text(text.account)),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(Space.lg),
          children: [
            _card(
              ListTile(
                leading: ExcludeSemantics(
                  child: CircleAvatar(
                    backgroundColor: theme.colorScheme.secondaryContainer,
                    foregroundColor: theme.colorScheme.onSecondaryContainer,
                    child: Text(widget.email.characters.first.toUpperCase()),
                  ),
                ),
                title: Text(text.signedInAs, style: theme.textTheme.bodySmall),
                subtitle: Text(
                  widget.email,
                  key: const Key('account-email'),
                  style: theme.textTheme.bodyLarge,
                ),
              ),
            ),
            const SizedBox(height: Space.lg),
            Section(
              title: text.language,
              divided: true,
              children: [
                for (final MapEntry(:key, :value) in _languageNames.entries)
                  _language(key, value, shown, theme),
              ],
            ),
            if (_failed)
              Padding(
                padding: const EdgeInsets.only(top: Space.sm),
                child: Semantics(
                  liveRegion: true,
                  child: Notice(
                    error: true,
                    child: Text(
                      text.languageFailed,
                      key: const Key('language-failed'),
                    ),
                  ),
                ),
              ),
            const SizedBox(height: Space.xl),
            OutlinedButton.icon(
              key: const Key('sign-out'),
              icon: const Icon(Icons.logout),
              label: Text(text.signOut),
              onPressed: widget.onSignOut,
            ),
          ],
        ),
      ),
    );
  }

  // Clipped, so a pressed row keeps the card's corners.
  Widget _card(Widget child) =>
      Card(clipBehavior: Clip.antiAlias, child: child);

  Widget _language(String code, String name, String shown, ThemeData theme) =>
      Semantics(
        inMutuallyExclusiveGroup: true,
        child: ListTile(
          key: Key('language-$code'),
          selected: code == shown,
          // Not primary, which is too faint for text on a dark page.
          selectedColor: theme.colorScheme.onSurface,
          enabled: _saving == null,
          title: Text(name, locale: Locale(code)),
          trailing: _saving == code
              ? const SizedBox.square(
                  dimension: 20,
                  child: CircularProgressIndicator(strokeWidth: 2),
                )
              : code == shown
              ? const Icon(Icons.check)
              : null,
          onTap: code == shown ? null : () => _choose(code),
        ),
      );
}
