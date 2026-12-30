import 'package:material_ui/material_ui.dart';

import 'package:rollbound/domain/models/session.dart';
import 'package:rollbound/ui/core/design/notice.dart';
import 'package:rollbound/ui/core/design/profile_card.dart';
import 'package:rollbound/ui/core/design/tokens.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';

/// The account, which is changed on the web.
class ManageAccountScreen extends StatelessWidget {
  const ManageAccountScreen({super.key, required this.user});

  final SessionUser user;

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    return Scaffold(
      appBar: AppBar(title: Text(text.manageAccount)),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(Space.lg),
          children: [
            ProfileCard(user),
            const SizedBox(height: Space.lg),
            Notice(child: Text(text.manageAccountHint)),
          ],
        ),
      ),
    );
  }
}
