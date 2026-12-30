import 'package:flutter/foundation.dart';

import 'package:rollbound/data/repositories/session_repository.dart';
import 'package:rollbound/domain/models/session.dart';

/// The account's password, and closing the account.
class ManageAccountViewModel extends ChangeNotifier {
  ManageAccountViewModel(this._session);

  final SessionRepository _session;
  bool _disposed = false;

  /// Null until read: an account made with Google alone has no password.
  bool? hasPassword;
  bool fetching = false;

  Future<void> load() async {
    fetching = true;
    _notify();
    hasPassword = await _session.hasPassword() ?? hasPassword;
    fetching = false;
    _notify();
  }

  /// Changes the password, or creates the first one when there is none.
  Future<AccountFailure?> savePassword(String current, String next) async {
    final failure = hasPassword!
        ? await _session.changePassword(current, next)
        : await _session.createPassword(next);
    // Also after a failure to create: it may exist by now.
    if (hasPassword == false) await load();
    return failure;
  }

  Future<AccountFailure?> archive() => _session.archive();

  Future<AccountFailure?> delete(String? password) => _session.delete(password);

  Future<void> signOut() => _session.signOut();

  void _notify() {
    if (!_disposed) notifyListeners();
  }

  @override
  void dispose() {
    _disposed = true;
    super.dispose();
  }
}
