import 'package:material_ui/material_ui.dart';

import 'package:rollbound/ui/core/l10n/app_localizations.dart';

/// Whether to sign out: asked only when [warning] says that something is lost.
Future<bool> confirmSignOut(BuildContext context, String? warning) async {
  if (warning == null) return true;
  final text = AppLocalizations.of(context);
  final confirmed = await showDialog<bool>(
    context: context,
    builder: (context) => AlertDialog(
      title: Text(text.signOutTitle),
      content: Text(warning),
      actions: [
        TextButton(
          key: const Key('cancel-sign-out'),
          onPressed: () => Navigator.of(context).pop(false),
          child: Text(MaterialLocalizations.of(context).cancelButtonLabel),
        ),
        FilledButton(
          key: const Key('confirm-sign-out'),
          onPressed: () => Navigator.of(context).pop(true),
          child: Text(text.signOut),
        ),
      ],
    ),
  );
  return confirmed ?? false;
}
