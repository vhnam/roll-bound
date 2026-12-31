import 'package:flutter/foundation.dart';
import 'package:material_ui/material_ui.dart';

import 'package:rollbound/ui/core/design/shell.dart';
import 'package:rollbound/ui/core/design/notice.dart';
import 'package:rollbound/ui/core/design/tokens.dart';
import 'package:rollbound/ui/core/design/labeled.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';
import 'package:rollbound/domain/models/session.dart';
import 'package:rollbound/ui/features/auth/view_models/sign_in_view_model.dart';

class SignInScreen extends StatefulWidget {
  const SignInScreen({super.key, required this.createViewModel});

  final SignInViewModel Function() createViewModel;

  @override
  State<SignInScreen> createState() => _SignInScreenState();
}

class _SignInScreenState extends State<SignInScreen> {
  late final _viewModel = widget.createViewModel();
  final _form = GlobalKey<FormState>();
  final _email = TextEditingController();
  final _password = TextEditingController();

  @override
  void dispose() {
    _viewModel.dispose();
    _email.dispose();
    _password.dispose();
    super.dispose();
  }

  void _submit() {
    if (_viewModel.busy || !_form.currentState!.validate()) return;
    _viewModel.signIn(_email.text, _password.text);
  }

  @override
  Widget build(BuildContext context) =>
      ListenableBuilder(listenable: _viewModel, builder: _screen);

  Widget _screen(BuildContext context, Widget? _) {
    final text = AppLocalizations.of(context);
    final failure = switch (_viewModel.failure) {
      null => null,
      SignInFailure.wrongCredentials => text.wrongCredentials,
      SignInFailure.noConnection => text.signInNeedsConnection,
      SignInFailure.unknown => text.somethingWrong,
      SignInFailure.googleFailed => text.googleFailed,
      SignInFailure.usePassword => text.usePassword,
    };
    return Scaffold(
      appBar: const BrandAppBar(),
      body: SafeArea(
        child: AutofillGroup(
          child: Form(
            key: _form,
            child: ListView(
              padding: const EdgeInsets.all(Space.xl),
              children: [
                if (_viewModel.closed case final closed?) ...[
                  Notice(
                    child: Text(
                      closed == AccountClosed.deleted
                          ? text.accountDeleted
                          : text.accountArchived,
                      key: Key('account-${closed.name}'),
                    ),
                  ),
                  const SizedBox(height: Space.lg),
                ],
                Labeled(
                  label: text.email,
                  child: TextFormField(
                    key: const Key('email'),
                    controller: _email,
                    keyboardType: TextInputType.emailAddress,
                    decoration: InputDecoration(
                      hintText: text.emailPlaceholder,
                    ),
                    autocorrect: false,
                    autofillHints: const [AutofillHints.email],
                    textInputAction: TextInputAction.next,
                    validator: (value) =>
                        value!.trim().isEmpty ? text.emailRequired : null,
                  ),
                ),
                const SizedBox(height: Space.lg),
                Labeled(
                  label: text.password,
                  child: TextFormField(
                    key: const Key('password'),
                    controller: _password,
                    obscureText: true,
                    decoration: InputDecoration(
                      hintText: text.passwordPlaceholder,
                    ),
                    autofillHints: const [AutofillHints.password],
                    onFieldSubmitted: (_) => _submit(),
                    validator: (value) =>
                        value!.isEmpty ? text.passwordRequired : null,
                  ),
                ),
                const SizedBox(height: Space.xl),
                if (failure != null) ...[
                  Semantics(
                    liveRegion: true,
                    child: Notice(
                      error: true,
                      child: Text(
                        failure,
                        key: Key('failure-${_viewModel.failure!.name}'),
                      ),
                    ),
                  ),
                  const SizedBox(height: Space.lg),
                ],
                FilledButton(
                  key: const Key('sign-in'),
                  onPressed: _viewModel.busy ? null : _submit,
                  child: Text(text.signIn),
                ),
                // iOS has no OAuth client yet.
                if (defaultTargetPlatform == TargetPlatform.android) ...[
                  const SizedBox(height: Space.md),
                  OutlinedButton(
                    key: const Key('google'),
                    onPressed: _viewModel.busy
                        ? null
                        : _viewModel.signInWithGoogle,
                    child: Text(text.continueWithGoogle),
                  ),
                ],
                const SizedBox(height: Space.lg),
                Text(text.webAccountHint, textAlign: TextAlign.center),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
