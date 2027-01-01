import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:http/http.dart' as http;

import 'package:rollbound/data/repositories/saved_copy.dart';
import 'package:rollbound/data/services/api_client.dart';
import 'package:rollbound/data/services/google_auth.dart';
import 'package:rollbound/domain/models/session.dart';

const _userKey = 'user';

/// Set while the phone's copy is still to be removed.
const _removeCopyKey = 'removeCopy';

/// What a proxy answers when the server cannot be reached.
const _gatewayErrors = {502, 503, 504};

/// Who is signed in.
class SessionRepository extends ChangeNotifier {
  SessionRepository({
    required this._api,
    required this._google,
    required this._copy,
  }) {
    _api.onUnauthorized = () async {
      // Sign-in answers 401 too: only a signed-in screen's session can end.
      if (status == SessionStatus.signedIn) await _end();
    };
  }

  final ApiClient _api;
  final GoogleAuth _google;
  final SavedCopy _copy;
  final _storage = const FlutterSecureStorage();

  SessionStatus status = SessionStatus.starting;
  SessionUser user = const SessionUser(id: '', name: '', email: '');

  /// The account's language, kept after sign-out. Null: follow the phone.
  String? language;

  /// Counts saves, so that a session asked before one cannot undo it.
  int _languageSaves = 0;

  /// The unsent changes that [SessionStatus.otherAccount] asks about.
  int othersUnsent = 0;

  /// Signing in restored an archived account.
  bool restored = false;

  AccountClosed? closed;

  /// Counts ended sessions, so that a read of one cannot bring it back.
  int _ends = 0;

  Future<void> start() async {
    try {
      language = await _storage.read(key: 'language');
      await _api.restoreCookies();
    } catch (_) {
      // Unreadable storage, such as a restored Android backup: sign in again.
      await _storage.deleteAll();
    }
    await _retryRemoval();
    await refresh();
  }

  /// Asks the server whether the session still holds. A failure to ask keeps a
  /// signed-in person signed in, and opens the saved logbook at start.
  Future<void> refresh() async {
    if (!_api.hasCookies) return await _end();
    final saves = _languageSaves;
    final ends = _ends;
    try {
      final response = await _api.get('/api/auth/get-session');
      if (ends != _ends) return;
      if (response.statusCode == 401) return await _end();
      if (response.statusCode != 200) throw http.ClientException('get-session');
      final body = jsonDecode(response.body) as Map<String, dynamic>?;
      if (body == null) return await _end();
      final json = body['user'] as Map<String, dynamic>;
      final signedIn = _userFromJson(json);
      final others = await _openCopy(signedIn.id);
      // Signed out meanwhile: the saved user must stay removed.
      if (ends != _ends) return;
      if (others > 0) {
        user = signedIn;
        othersUnsent = others;
        status = SessionStatus.otherAccount;
        notifyListeners();
        return;
      }
      try {
        await _storage.write(key: _userKey, value: jsonEncode(json));
      } catch (_) {
        // Only the next start without a connection needs it.
      }
      if (ends != _ends) return;
      user = signedIn;
      if (saves == _languageSaves) language = json['language'] as String?;
      await _saveLanguage();
      status = SessionStatus.signedIn;
    } catch (_) {
      if (status == SessionStatus.signedIn || ends != _ends) return;
      status = await _openSaved()
          ? SessionStatus.signedIn
          : SessionStatus.unreachable;
    }
    notifyListeners();
  }

  /// Opens the copy for the account that the server named. A copy still to be
  /// removed is replaced first, so that a later removal cannot take the changes
  /// recorded from now on. While that fails, the copy stays closed.
  Future<int> _openCopy(String accountId) async {
    final ends = _ends;
    try {
      if (await _storage.read(key: _removeCopyKey) != null) {
        _copy.close();
        await _copy.replaceAll(accountId);
        await _storage.delete(key: _removeCopyKey);
      }
    } catch (_) {
      return 0;
    }
    // Signed out meanwhile: the copy stays closed.
    return ends == _ends ? await _copy.open(accountId) : 0;
  }

  /// Removes the other account's changes, as agreed, and opens this account.
  /// False when they cannot be removed.
  Future<bool> discardOthers() async {
    try {
      await _copy.replaceAll(user.id);
    } catch (_) {
      return false;
    }
    await refresh();
    return true;
  }

  /// Whether the saved user and their saved logbook could be opened.
  Future<bool> _openSaved() async {
    try {
      final saved = await _storage.read(key: _userKey);
      if (saved == null) return false;
      final kept = _userFromJson(jsonDecode(saved) as Map<String, dynamic>);
      await _copy.open(kept.id);
      // An unreadable copy opens too, to say so.
      if (!_copy.has(Collection.rolls) && !_copy.unreadable) return false;
      user = kept;
      return true;
    } catch (_) {
      return false;
    }
  }

  SessionUser _userFromJson(Map<String, dynamic> json) => SessionUser(
    id: json['id'] as String,
    name: json['name'] as String,
    email: json['email'] as String,
    image: json['image'] as String?,
    admin: json['role'] == 'admin',
  );

  /// Saves it to the account. False leaves the previous language.
  Future<bool> setLanguage(String value) async {
    final ends = _ends;
    try {
      final response = await _api.put('/api/account/language', {
        'language': value,
      });
      if (response.statusCode != 204) return false;
    } catch (_) {
      return false;
    }
    // Another account may be signed in by now: its language stays.
    if (ends != _ends) return false;
    _languageSaves++;
    language = value;
    notifyListeners();
    try {
      await _saveLanguage();
    } catch (_) {
      // The account has it: the next session read brings it back.
    }
    return true;
  }

  // Deleting is what a null value does.
  Future<void> _saveLanguage() =>
      _storage.write(key: 'language', value: language);

  Future<SignInFailure?> signIn(String address, String password) => _signIn(
    '/api/auth/sign-in/email',
    {'email': address, 'password': password},
    (response) => response.statusCode == 401
        ? SignInFailure.wrongCredentials
        : SignInFailure.unknown,
  );

  /// Null also when the person cancels.
  Future<SignInFailure?> signInWithGoogle() async {
    final String? token;
    try {
      token = await _google.idToken();
    } catch (_) {
      return SignInFailure.googleFailed;
    }
    if (token == null) return null;
    return _signIn(
      '/api/auth/sign-in/social',
      {
        'provider': 'google',
        'idToken': {'token': token},
      },
      // The server will not join Google to a password account whose email was
      // never verified.
      (response) => response.body.contains('OAUTH_LINK_ERROR')
          ? SignInFailure.usePassword
          : SignInFailure.googleFailed,
    );
  }

  Future<SignInFailure?> _signIn(
    String path,
    Map<String, Object?> body,
    SignInFailure Function(http.Response) refusal,
  ) async {
    await _retryRemoval();
    try {
      // The new session's cookies must never open the previous account's copy.
      await _storage.delete(key: _userKey);
      final response = await _api.post(path, body);
      if (_gatewayErrors.contains(response.statusCode)) {
        return SignInFailure.noConnection;
      }
      if (response.statusCode != 200) return refusal(response);
    } catch (_) {
      return SignInFailure.noConnection;
    }
    closed = null;
    // Shown once; the cookie itself is not needed again.
    restored = await _api.takeCookie('roll_bound.restored');
    await refresh();
    return null;
  }

  /// Whether the account signs in with a password. Null when it cannot be read.
  Future<bool?> hasPassword() async {
    try {
      final response = await _api.get('/api/auth/list-accounts');
      if (response.statusCode != 200) return null;
      return (jsonDecode(response.body) as List).any(
        (account) => (account as Map)['providerId'] == 'credential',
      );
    } catch (_) {
      return null;
    }
  }

  /// Signs out every other session.
  Future<AccountFailure?> changePassword(String current, String next) =>
      _account(
        () => _api.post('/api/auth/change-password', {
          'currentPassword': current,
          'newPassword': next,
          'revokeOtherSessions': true,
        }),
      );

  /// For an account that has none. Signs out every other session.
  Future<AccountFailure?> createPassword(String next) =>
      _account(() => _api.put('/api/account/password', {'newPassword': next}));

  /// Keeps all data and signs out everywhere. Signing in again restores it.
  Future<AccountFailure?> archive() => _close(
    AccountClosed.archived,
    () => _api.post('/api/account/archive', {}),
  );

  /// [password] is null for an account without one.
  Future<AccountFailure?> delete(String? password) => _close(
    AccountClosed.deleted,
    () => _api.post('/api/auth/delete-user', {'password': ?password}),
  );

  Future<AccountFailure?> _close(
    AccountClosed result,
    Future<http.Response> Function() request,
  ) async {
    final ends = _ends;
    final accountId = user.id;
    final failure = await _account(request);
    if (failure != null) return failure;
    if (ends != _ends) {
      await _forgetEnded(accountId, result);
      return null;
    }
    closed = result;
    try {
      await _google.signOut();
    } catch (_) {}
    await _forget();
    return null;
  }

  /// [_forget] for an account whose session ended before the server confirmed
  /// its closure: by now another may be signed in, and all that is theirs stays.
  Future<void> _forgetEnded(String accountId, AccountClosed result) async {
    // Signed in again meanwhile, which restores an archived account.
    if (status == SessionStatus.signedIn && user.id == accountId) return;
    try {
      final saved = await _storage.read(key: _userKey);
      if (saved != null &&
          _userFromJson(jsonDecode(saved) as Map<String, dynamic>).id ==
              accountId) {
        await _storage.delete(key: _userKey);
      }
    } catch (_) {}
    var removed = false;
    try {
      removed = await _copy.removeKeptOf(accountId);
    } catch (_) {
      // shortcut: not tried again, as the removal mark takes any account's
      // copy; mark the account's ID if a failed removal must be retried.
    }
    if (!_api.hasCookies) {
      closed = result;
      try {
        await _google.signOut();
      } catch (_) {}
      notifyListeners();
    } else if (removed && status == SessionStatus.otherAccount) {
      // Nothing is left to ask about.
      await refresh();
    }
  }

  Future<AccountFailure?> _account(
    Future<http.Response> Function() request,
  ) async {
    try {
      final response = await request();
      if (response.statusCode == 200 || response.statusCode == 204) return null;
      if (_gatewayErrors.contains(response.statusCode)) {
        return AccountFailure.noConnection;
      }
      final body = response.body;
      if (body.contains('INVALID_PASSWORD')) {
        return AccountFailure.wrongPassword;
      }
      if (body.contains('PASSWORD_ALREADY_SET')) {
        return AccountFailure.passwordAlreadySet;
      }
      if (body.contains('SESSION_EXPIRED') ||
          body.contains('SESSION_NOT_FRESH')) {
        return AccountFailure.signInAgain;
      }
    } on http.ClientException {
      return AccountFailure.noConnection;
    } on TimeoutException {
      return AccountFailure.noConnection;
    } catch (_) {}
    return AccountFailure.failed;
  }

  Future<void> signOut() => _signOut(_forget);

  /// Signs out of the account that was asked about another's changes, and keeps
  /// them locked for their owner.
  Future<void> keepOthers() => _signOut(_end);

  Future<void> _signOut(Future<void> Function() leave) async {
    // Asked first, so that it takes the cookie along. Offline, it fails and the
    // phone forgets the session all the same.
    final sent = _api
        .post('/api/auth/sign-out', {})
        .then<void>((_) {}, onError: (_) {});
    // Sync stops here: nothing more is sent or kept for this account.
    _copy.close();
    await leave();
    try {
      // So that the next sign-in asks which account.
      await _google.signOut();
    } catch (_) {}
    await sent;
  }

  /// Signs out and removes what the phone keeps of the account. A session that
  /// only ended keeps it, locked.
  Future<void> _forget() async {
    _ends++;
    // Each on its own, so that one failing does not keep the other. What is left
    // is locked, as the cookies go all the same.
    try {
      await _storage.write(key: _removeCopyKey, value: 'true');
    } catch (_) {}
    try {
      await _storage.delete(key: _userKey);
    } catch (_) {}
    await _removeCopy();
    await _end();
  }

  Future<void> _removeCopy() async {
    try {
      await _copy.remove();
      await _storage.delete(key: _removeCopyKey);
    } catch (_) {
      // Still marked: tried again at the next start or sign-in.
    }
  }

  Future<void> _retryRemoval() async {
    try {
      if (await _storage.read(key: _removeCopyKey) == null) return;
    } catch (_) {
      return;
    }
    await _removeCopy();
  }

  Future<void> _end() async {
    _ends++;
    _copy.close();
    restored = false;
    status = SessionStatus.signedOut;
    await _api.clearCookies();
    notifyListeners();
  }
}
