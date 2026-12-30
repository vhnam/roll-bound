import 'package:flutter/foundation.dart';

import 'package:rollbound/data/repositories/session_repository.dart';
import 'package:rollbound/domain/models/session.dart';

class SignInViewModel extends ChangeNotifier {
  SignInViewModel(this._session);

  final SessionRepository _session;

  /// What just became of the account that was signed in.
  AccountClosed? get closed => _session.closed;

  SignInFailure? _failure;
  bool _busy = false;
  bool _disposed = false;

  SignInFailure? get failure => _failure;
  bool get busy => _busy;

  Future<void> signIn(String email, String password) =>
      _run(() => _session.signIn(email.trim(), password));

  Future<void> signInWithGoogle() => _run(_session.signInWithGoogle);

  Future<void> _run(Future<SignInFailure?> Function() attempt) async {
    if (_busy) return;
    _busy = true;
    _failure = null;
    _notify();
    _failure = await attempt();
    _busy = false;
    _notify();
  }

  // Signing in replaces the screen, and disposes this, before the attempt returns.
  void _notify() {
    if (!_disposed) notifyListeners();
  }

  @override
  void dispose() {
    _disposed = true;
    super.dispose();
  }
}
