import 'package:flutter/foundation.dart';
import 'package:material_ui/material_ui.dart';

import 'package:rollbound/ui/core/confirm_sign_out.dart';
import 'package:rollbound/domain/models/session.dart';
import 'package:rollbound/ui/core/design/profile_card.dart';
import 'package:rollbound/ui/core/design/notice.dart';
import 'package:rollbound/ui/core/design/section.dart';
import 'package:rollbound/ui/core/design/shell.dart';
import 'package:rollbound/ui/core/design/tokens.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';

// Each language under its own name, in every language of the app.
const _languageNames = {'en': 'English', 'vi': 'Tiếng Việt'};

class SettingsScreen extends StatefulWidget {
  const SettingsScreen({
    super.key,
    required this.user,
    required this.onProfile,
    required this.theme,
    required this.onTheme,
    required this.onLanguage,
    required this.onTerms,
    required this.onPrivacy,
    required this.onSignOut,
    required this.unsentWarning,
  });

  final String? Function(AppLocalizations text) unsentWarning;

  final SessionUser user;
  final VoidCallback onProfile;
  final ValueListenable<ThemeMode> theme;
  final ValueChanged<ThemeMode> onTheme;

  /// Opens the terms of service. False when the phone could not.
  final Future<bool> Function() onTerms;

  /// Opens the privacy policy. False when the phone could not.
  final Future<bool> Function() onPrivacy;

  /// Saves the language. False when it could not.
  final Future<bool> Function(String) onLanguage;
  final VoidCallback onSignOut;

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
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

  Future<void> _openPage(
    AppLocalizations text,
    Future<bool> Function() open,
  ) async {
    final messenger = ScaffoldMessenger.of(context);
    if (await open()) return;
    messenger.showSnackBar(SnackBar(content: Text(text.linkFailed)));
  }

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    final theme = Theme.of(context);
    // The one shown, which is the phone's until one is chosen.
    final shown = Localizations.localeOf(context).languageCode;
    return Scaffold(
      appBar: AppBar(title: Text(text.settings)),
      body: PageBody(
        child: ListView(
          padding: const EdgeInsets.all(Space.lg),
          children: [
            ProfileCard(widget.user, onTap: widget.onProfile),
            const SizedBox(height: Space.xl),
            _heading(text.appearance, theme),
            ValueListenableBuilder(
              valueListenable: widget.theme,
              builder: (context, chosen, _) => Section(
                title: text.theme,
                divided: true,
                children: [
                  for (final mode in ThemeMode.values) _theme(mode, chosen),
                ],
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
            _heading(text.legal, theme),
            // Clipped, so a pressed row keeps the card's corners.
            Card(
              clipBehavior: Clip.antiAlias,
              child: Column(
                children: [
                  ListTile(
                    key: const Key('terms'),
                    title: Text(text.termsOfService),
                    trailing: const Icon(Icons.open_in_new),
                    onTap: () => _openPage(text, widget.onTerms),
                  ),
                  const Divider(),
                  ListTile(
                    key: const Key('privacy'),
                    title: Text(text.privacyPolicy),
                    trailing: const Icon(Icons.open_in_new),
                    onTap: () => _openPage(text, widget.onPrivacy),
                  ),
                ],
              ),
            ),
            const SizedBox(height: Space.xl),
            OutlinedButton.icon(
              key: const Key('sign-out'),
              icon: const Icon(Icons.logout),
              label: Text(text.signOut),
              onPressed: () async {
                final warning = widget.unsentWarning(text);
                if (await confirmSignOut(context, warning)) widget.onSignOut();
              },
            ),
          ],
        ),
      ),
    );
  }

  Widget _heading(String title, ThemeData theme) => Padding(
    padding: const EdgeInsets.only(bottom: Space.sm),
    child: Semantics(
      header: true,
      child: Text(title, style: theme.textTheme.titleMedium),
    ),
  );

  Widget _theme(ThemeMode mode, ThemeMode chosen) {
    final text = AppLocalizations.of(context);
    return Semantics(
      inMutuallyExclusiveGroup: true,
      child: ListTile(
        key: Key('theme-${mode.name}'),
        selected: mode == chosen,
        selectedColor: Theme.of(context).colorScheme.onSurface,
        title: Text(switch (mode) {
          ThemeMode.system => text.themeSystem,
          ThemeMode.light => text.themeLight,
          ThemeMode.dark => text.themeDark,
        }),
        trailing: mode == chosen ? const Icon(Icons.check) : null,
        onTap: () => widget.onTheme(mode),
      ),
    );
  }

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
