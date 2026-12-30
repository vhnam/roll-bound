import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:http/http.dart' as http;

import 'package:rollbound/data/services/api_client.dart';
import 'package:rollbound/data/services/google_auth.dart';
import 'package:rollbound/domain/models/session.dart';

/// Who is signed in.
class SessionRepository extends ChangeNotifier {
  SessionRepository({required this._api, required this._google}) {
    _api.onUnauthorized = () async {
      // Sign-in answers 401 too: only a signed-in screen's session can end.
      if (status == SessionStatus.signedIn) await _end();
    };
  }

  final ApiClient _api;
  final GoogleAuth _google;
  final _storage = const FlutterSecureStorage();

  SessionStatus status = SessionStatus.starting;
  SessionUser user = const SessionUser(name: '', email: '');

  /// The account's language, kept after sign-out. Null: follow the phone.
  String? language;

  /// Counts saves, so that a session asked before one cannot undo it.
  int _languageSaves = 0;

  /// Signing in restored an archived account.
  bool restored = false;

  Future<void> start() async {
    try {
      language = await _storage.read(key: 'language');
      await _api.restoreCookies();
    } catch (_) {
      // Unreadable storage, such as a restored Android backup: sign in again.
      await _storage.deleteAll();
    }
    await refresh();
  }

  /// Asks the server whether the session still holds. A failure to ask keeps a
  /// signed-in person signed in.
  Future<void> refresh() async {
    if (!_api.hasCookies) return await _end();
    final saves = _languageSaves;
    try {
      final response = await _api.get('/api/auth/get-session');
      if (response.statusCode == 401) return;
      if (response.statusCode != 200) throw http.ClientException('get-session');
      final body = jsonDecode(response.body) as Map<String, dynamic>?;
      if (body == null) return await _end();
      final json = body['user'] as Map<String, dynamic>;
      user = SessionUser(
        name: json['name'] as String,
        email: json['email'] as String,
        image: json['image'] as String?,
      );
      if (saves == _languageSaves) language = json['language'] as String?;
      await _saveLanguage();
      status = SessionStatus.signedIn;
    } catch (_) {
      if (status == SessionStatus.signedIn) return;
      status = SessionStatus.unreachable;
    }
    notifyListeners();
  }

  /// Saves it to the account. False leaves the previous language.
  Future<bool> setLanguage(String value) async {
    try {
      final response = await _api.put('/api/account/language', {
        'language': value,
      });
      if (response.statusCode != 204) return false;
    } catch (_) {
      return false;
    }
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
    try {
      final response = await _api.post(path, body);
      if (response.statusCode == 502) return SignInFailure.noConnection;
      if (response.statusCode != 200) return refusal(response);
    } catch (_) {
      return SignInFailure.noConnection;
    }
    // Shown once; the cookie itself is not needed again.
    restored = await _api.takeCookie('roll_bound.restored');
    await refresh();
    return null;
  }

  Future<void> signOut() async {
    try {
      await _api.post('/api/auth/sign-out', {});
    } catch (_) {
      // Offline: the phone still forgets the session.
    }
    try {
      // So that the next sign-in asks which account.
      await _google.signOut();
    } catch (_) {}
    await _end();
  }

  Future<void> _end() async {
    restored = false;
    status = SessionStatus.signedOut;
    await _api.clearCookies();
    notifyListeners();
  }
}
