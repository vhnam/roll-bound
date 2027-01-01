import 'package:material_ui/material_ui.dart';

import 'package:rollbound/domain/models/session.dart';
import 'package:rollbound/ui/core/confirm_sign_out.dart';
import 'package:rollbound/ui/core/design/buttons.dart';
import 'package:rollbound/ui/core/design/labeled.dart';
import 'package:rollbound/ui/core/design/notice.dart';
import 'package:rollbound/ui/core/design/profile_card.dart';
import 'package:rollbound/ui/core/design/section.dart';
import 'package:rollbound/ui/core/design/shell.dart';
import 'package:rollbound/ui/core/design/tokens.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';
import 'package:rollbound/ui/features/profile/view_models/manage_account_view_model.dart';

String _message(AppLocalizations text, AccountFailure failure) =>
    switch (failure) {
      AccountFailure.wrongPassword => text.wrongPassword,
      AccountFailure.passwordAlreadySet => text.passwordAlreadySet,
      AccountFailure.signInAgain => text.signInAgain,
      AccountFailure.noConnection => text.accountNeedsConnection,
      AccountFailure.failed => text.somethingWrong,
    };

Widget _error(String message) => Semantics(
  liveRegion: true,
  child: Notice(
    error: true,
    child: Text(message, key: const Key('account-failed')),
  ),
);

Widget _passwordField(
  String key,
  String label,
  String hint,
  TextEditingController controller, {
  String? Function(String?)? validator,
}) => Labeled(
  label: label,
  child: TextFormField(
    key: Key(key),
    controller: controller,
    obscureText: true,
    decoration: InputDecoration(hintText: hint),
    validator: validator,
  ),
);

/// The password, and archiving or deleting the account, as on the web.
class ManageAccountScreen extends StatefulWidget {
  const ManageAccountScreen({
    super.key,
    required this.user,
    required this.createViewModel,
    required this.unsentWarning,
  });

  final String? Function(AppLocalizations text) unsentWarning;

  final SessionUser user;
  final ManageAccountViewModel Function() createViewModel;

  @override
  State<ManageAccountScreen> createState() => _ManageAccountScreenState();
}

class _ManageAccountScreenState extends State<ManageAccountScreen> {
  late final _viewModel = widget.createViewModel();
  final _form = GlobalKey<FormState>();
  final _current = TextEditingController();
  final _password = TextEditingController();
  final _confirm = TextEditingController();
  bool _saving = false;
  AccountFailure? _failure;

  /// What the last save did, until the next one.
  String? _saved;

  @override
  void initState() {
    super.initState();
    _viewModel.load();
  }

  @override
  void dispose() {
    _viewModel.dispose();
    _current.dispose();
    _password.dispose();
    _confirm.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (_saving || !_form.currentState!.validate()) return;
    final text = AppLocalizations.of(context);
    final creating = _viewModel.hasPassword == false;
    setState(() {
      _saving = true;
      _failure = null;
      _saved = null;
    });
    final failure = await _viewModel.savePassword(
      _current.text,
      _password.text,
    );
    if (!mounted) return;
    setState(() {
      _saving = false;
      _failure = failure;
      if (failure != null) return;
      _saved = creating ? text.passwordCreated : text.passwordChanged;
      _current.clear();
      _password.clear();
      _confirm.clear();
    });
  }

  void _close({required bool delete}) => showDialog<void>(
    context: context,
    barrierDismissible: false,
    builder: (_) => _CloseDialog(
      viewModel: _viewModel,
      delete: delete,
      unsentWarning: widget.unsentWarning,
    ),
  );

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    return Scaffold(
      appBar: AppBar(title: Text(text.manageAccount)),
      body: PageBody(
        child: ListenableBuilder(
          listenable: _viewModel,
          builder: (context, _) => ListView(
            padding: const EdgeInsets.all(Space.lg),
            children: [
              ProfileCard(widget.user),
              const SizedBox(height: Space.lg),
              Section(title: text.password, children: _passwordSection(text)),
              const SizedBox(height: Space.lg),
              Section(
                title: text.closeAccount,
                children: [
                  Text(text.archiveHint),
                  OutlinedButton(
                    key: const Key('archive'),
                    onPressed: () => _close(delete: false),
                    child: Text(text.archiveAccount),
                  ),
                  const Divider(),
                  // The server refuses it too: only the operator removes the
                  // admin role.
                  if (widget.user.admin)
                    Text(text.adminDeleteBlocked)
                  else ...[
                    Text(text.deleteHint),
                    FilledButton(
                      key: const Key('delete'),
                      style: destructiveButtonStyle(context),
                      onPressed: () => _close(delete: true),
                      child: Text(text.deleteAccount),
                    ),
                  ],
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  List<Widget> _passwordSection(AppLocalizations text) {
    final has = _viewModel.hasPassword;
    if (has == null) {
      return [
        if (_viewModel.fetching)
          const Center(child: CircularProgressIndicator())
        else ...[
          _error(text.passwordLoadFailed),
          OutlinedButton(
            key: const Key('password-retry'),
            onPressed: _viewModel.load,
            child: Text(text.retry),
          ),
        ],
      ];
    }
    return [
      Form(
        key: _form,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          spacing: Space.md,
          children: [
            if (!has) Text(text.googleOnly),
            if (has)
              _passwordField(
                'current-password',
                text.currentPassword,
                text.currentPasswordPlaceholder,
                _current,
                validator: (value) =>
                    value!.isEmpty ? text.currentPasswordRequired : null,
              ),
            _passwordField(
              'new-password',
              text.newPassword,
              text.newPasswordPlaceholder,
              _password,
              // The web's rules.
              validator: (value) => value!.length < 8
                  ? text.passwordMin
                  : value.length > 128
                  ? text.passwordMax
                  : null,
            ),
            _passwordField(
              'confirm-password',
              text.confirmPassword,
              text.confirmPasswordPlaceholder,
              _confirm,
              validator: (value) =>
                  value != _password.text ? text.passwordsDiffer : null,
            ),
            if (_failure case final failure?) _error(_message(text, failure)),
            if (_saved case final saved?)
              Semantics(liveRegion: true, child: Notice(child: Text(saved))),
            FilledButton(
              key: const Key('save-password'),
              onPressed: _saving ? null : _save,
              child: Text(has ? text.changePassword : text.createPassword),
            ),
          ],
        ),
      ),
    ];
  }
}

/// Asks before archiving or deleting. Success ends the session, which closes
/// this with every other screen.
class _CloseDialog extends StatefulWidget {
  const _CloseDialog({
    required this.viewModel,
    required this.delete,
    required this.unsentWarning,
  });

  final String? Function(AppLocalizations text) unsentWarning;

  final ManageAccountViewModel viewModel;
  final bool delete;

  @override
  State<_CloseDialog> createState() => _CloseDialogState();
}

class _CloseDialogState extends State<_CloseDialog> {
  final _password = TextEditingController();
  bool _pending = false;
  AccountFailure? _failure;
  bool _passwordMissing = false;

  @override
  void dispose() {
    _password.dispose();
    super.dispose();
  }

  Future<void> _confirm(bool needsPassword) async {
    if (needsPassword && _password.text.isEmpty) {
      setState(() => _passwordMissing = true);
      return;
    }
    setState(() {
      _pending = true;
      _passwordMissing = false;
      _failure = null;
    });
    final failure = widget.delete
        ? await widget.viewModel.delete(needsPassword ? _password.text : null)
        : await widget.viewModel.archive();
    if (!mounted || failure == null) return;
    setState(() {
      _pending = false;
      _failure = failure;
    });
  }

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    final delete = widget.delete;
    return PopScope(
      canPop: !_pending,
      child: ListenableBuilder(
        listenable: widget.viewModel,
        builder: (context, _) {
          // The sign-in methods decide whether to ask for the password.
          final has = widget.viewModel.hasPassword;
          final needsPassword = delete && has == true;
          return AlertDialog(
            scrollable: true,
            title: Text(delete ? text.deleteTitle : text.archiveTitle),
            content: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              mainAxisSize: MainAxisSize.min,
              spacing: Space.md,
              children: [
                Text(delete ? text.deleteDescription : text.archiveDescription),
                if (widget.unsentWarning(text) case final warning?)
                  Notice(error: true, child: Text(warning)),
                if (needsPassword)
                  _passwordField(
                    'delete-password',
                    text.password,
                    text.passwordPlaceholder,
                    _password,
                  ),
                if (_passwordMissing) _error(text.passwordRequired),
                if (delete && has == null) _error(text.passwordLoadFailed),
                if (_failure case final failure?)
                  _error(_message(text, failure)),
                if (_failure == AccountFailure.signInAgain)
                  OutlinedButton(
                    onPressed: () async {
                      final warning = widget.unsentWarning(text);
                      if (await confirmSignOut(context, warning)) {
                        await widget.viewModel.signOut();
                      }
                    },
                    child: Text(text.signOut),
                  ),
              ],
            ),
            actions: [
              TextButton(
                onPressed: _pending ? null : () => Navigator.pop(context),
                child: Text(
                  MaterialLocalizations.of(context).cancelButtonLabel,
                ),
              ),
              FilledButton(
                key: const Key('confirm-close'),
                style: delete ? destructiveButtonStyle(context) : null,
                onPressed: _pending || (delete && has == null)
                    ? null
                    : () => _confirm(needsPassword),
                child: Text(delete ? text.deleteAccount : text.archiveAccount),
              ),
            ],
          );
        },
      ),
    );
  }
}
