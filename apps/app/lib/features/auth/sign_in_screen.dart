import 'package:flutter/foundation.dart';
import 'package:material_ui/material_ui.dart';

import 'package:rollbound/shared/l10n/app_localizations.dart';
import 'package:rollbound/shared/session/session.dart';

class SignInScreen extends StatefulWidget {
  const SignInScreen({super.key, required this.session});

  final Session session;

  @override
  State<SignInScreen> createState() => _SignInScreenState();
}

class _SignInScreenState extends State<SignInScreen> {
  final _form = GlobalKey<FormState>();
  final _email = TextEditingController();
  final _password = TextEditingController();
  SignInFailure? _failure;
  bool _busy = false;

  @override
  void dispose() {
    _email.dispose();
    _password.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_busy || !_form.currentState!.validate()) return;
    await _run(() => widget.session.signIn(_email.text.trim(), _password.text));
  }

  Future<void> _run(Future<SignInFailure?> Function() signIn) async {
    if (_busy) return;
    setState(() {
      _busy = true;
      _failure = null;
    });
    final failure = await signIn();
    if (!mounted) return;
    setState(() {
      _busy = false;
      _failure = failure;
    });
  }

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    final failure = switch (_failure) {
      null => null,
      SignInFailure.wrongCredentials => text.wrongCredentials,
      SignInFailure.noConnection => text.noConnection,
      SignInFailure.unknown => text.somethingWrong,
      SignInFailure.googleFailed => text.googleFailed,
      SignInFailure.usePassword => text.usePassword,
    };
    return Scaffold(
      appBar: AppBar(
        title: Row(
          spacing: 12,
          children: [
            Image.asset('assets/logo.png', width: 32, height: 32),
            const Text('Rollbound'),
          ],
        ),
      ),
      body: SafeArea(
        child: AutofillGroup(
          child: Form(
            key: _form,
            child: ListView(
              padding: const EdgeInsets.all(24),
              children: [
                TextFormField(
                  key: const Key('email'),
                  controller: _email,
                  keyboardType: TextInputType.emailAddress,
                  autocorrect: false,
                  autofillHints: const [AutofillHints.email],
                  textInputAction: TextInputAction.next,
                  decoration: InputDecoration(labelText: text.email),
                  validator: (value) =>
                      value!.trim().isEmpty ? text.emailRequired : null,
                ),
                const SizedBox(height: 16),
                TextFormField(
                  key: const Key('password'),
                  controller: _password,
                  obscureText: true,
                  autofillHints: const [AutofillHints.password],
                  onFieldSubmitted: (_) => _submit(),
                  decoration: InputDecoration(labelText: text.password),
                  validator: (value) =>
                      value!.isEmpty ? text.passwordRequired : null,
                ),
                const SizedBox(height: 24),
                if (failure != null) ...[
                  Semantics(
                    liveRegion: true,
                    child: Text(
                      failure,
                      key: Key('failure-${_failure!.name}'),
                      style: TextStyle(
                        color: Theme.of(context).colorScheme.error,
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                ],
                FilledButton(
                  key: const Key('sign-in'),
                  onPressed: _busy ? null : _submit,
                  child: Text(text.signIn),
                ),
                // iOS has no OAuth client yet.
                if (defaultTargetPlatform == TargetPlatform.android) ...[
                  const SizedBox(height: 12),
                  OutlinedButton(
                    key: const Key('google'),
                    onPressed: _busy
                        ? null
                        : () => _run(widget.session.signInWithGoogle),
                    child: Text(text.continueWithGoogle),
                  ),
                ],
                const SizedBox(height: 16),
                Text(text.webAccountHint, textAlign: TextAlign.center),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
