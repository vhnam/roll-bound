import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:http/http.dart' as http;

import 'package:rollbound/shared/session/google_auth.dart';

enum SessionStatus { starting, unreachable, signedOut, signedIn }

enum SignInFailure {
  wrongCredentials,
  noConnection,
  unknown,
  googleFailed,
  usePassword,
}

/// The signed-in account and the cookies that prove it. Never log a cookie.
class Session extends ChangeNotifier {
  Session({
    required this.serverUrl,
    required this._client,
    required this._google,
  });

  final Uri serverUrl;
  final http.Client _client;
  final GoogleAuth _google;
  final _storage = const FlutterSecureStorage();
  final _cookies = <String, String>{};

  SessionStatus status = SessionStatus.starting;
  String email = '';

  /// The account's language, kept after sign-out. Null: follow the phone.
  String? language;

  /// Signing in restored an archived account.
  bool restored = false;

  Future<void> start() async {
    try {
      language = await _storage.read(key: 'language');
      final saved = await _storage.read(key: 'cookies');
      if (saved != null) {
        _cookies.addAll(Map<String, String>.from(jsonDecode(saved) as Map));
      }
    } catch (_) {
      // Unreadable storage, such as a restored Android backup: sign in again.
      await _storage.deleteAll();
    }
    await refresh();
  }

  /// Asks the server whether the session still holds. A failure to ask keeps a
  /// signed-in person signed in.
  Future<void> refresh() async {
    if (_cookies.isEmpty) return await _end();
    try {
      final response = await _send('GET', '/api/auth/get-session');
      if (response.statusCode == 401) return;
      if (response.statusCode != 200) throw http.ClientException('get-session');
      final body = jsonDecode(response.body) as Map<String, dynamic>?;
      if (body == null) return await _end();
      final user = body['user'] as Map<String, dynamic>;
      email = user['email'] as String;
      language = user['language'] as String?;
      if (language == null) {
        await _storage.delete(key: 'language');
      } else {
        await _storage.write(key: 'language', value: language);
      }
      status = SessionStatus.signedIn;
    } catch (_) {
      if (status == SessionStatus.signedIn) return;
      status = SessionStatus.unreachable;
    }
    notifyListeners();
  }

  /// A read with the session. A refused session signs out.
  Future<http.Response> get(String path) => _send('GET', path);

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
      final response = await _send('POST', path, body);
      if (response.statusCode == 502) return SignInFailure.noConnection;
      if (response.statusCode != 200) return refusal(response);
    } catch (_) {
      return SignInFailure.noConnection;
    }
    // Shown once; the cookie itself is not needed again.
    restored = _cookies.remove('roll_bound.restored') != null;
    await _saveCookies();
    await refresh();
    return null;
  }

  Future<void> signOut() async {
    try {
      await _send('POST', '/api/auth/sign-out', {});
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
    _cookies.clear();
    restored = false;
    status = SessionStatus.signedOut;
    await _storage.delete(key: 'cookies');
    notifyListeners();
  }

  Future<http.Response> _send(
    String method,
    String path, [
    Map<String, Object?>? body,
  ]) async {
    final request = http.Request(method, serverUrl.resolve(path));
    // The server refuses a write without a trusted origin: its own address is one.
    if (method != 'GET') request.headers['origin'] = serverUrl.origin;
    if (_cookies.isNotEmpty) {
      request.headers['cookie'] = _cookies.entries
          .map((cookie) => '${cookie.key}=${cookie.value}')
          .join('; ');
    }
    if (body != null) {
      request.headers['content-type'] = 'application/json';
      request.body = jsonEncode(body);
    }
    final response = await http.Response.fromStream(
      await _client.send(request).timeout(const Duration(seconds: 15)),
    ).timeout(const Duration(seconds: 15));

    final setCookies = response.headersSplitValues['set-cookie'] ?? const [];
    for (final header in setCookies) {
      final pair = header.split(';').first;
      final separator = pair.indexOf('=');
      if (separator < 1) continue;
      final name = pair.substring(0, separator).trim();
      final value = pair.substring(separator + 1);
      if (value.isEmpty ||
          header.toLowerCase().contains(RegExp(r'max-age=0(;|$)'))) {
        _cookies.remove(name);
      } else {
        _cookies[name] = value;
      }
    }
    if (setCookies.isNotEmpty) await _saveCookies();
    // A 401 on a signed-in screen means the session ended. Sign-in answers 401 too.
    if (response.statusCode == 401 && status == SessionStatus.signedIn) {
      await _end();
    }
    return response;
  }

  Future<void> _saveCookies() =>
      _storage.write(key: 'cookies', value: jsonEncode(_cookies));
}
