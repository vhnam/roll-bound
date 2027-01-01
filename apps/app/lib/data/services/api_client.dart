import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:http/http.dart' as http;

List<T> listFromJson<T>(
  List<dynamic> items,
  T Function(Map<String, dynamic> json) fromJson,
) => [for (final json in items) fromJson(json as Map<String, dynamic>)];

/// What a proxy answers when the server cannot be reached.
const gatewayErrors = {502, 503, 504};

/// Requests to the API, with the cookies that prove the session. Never log a cookie.
class ApiClient {
  ApiClient({required this.serverUrl, required this._client});

  final Uri serverUrl;
  final http.Client _client;
  final _storage = const FlutterSecureStorage();
  final _cookies = <String, String>{};

  /// Counts cleared sessions, so that a late answer cannot change the session.
  int _clears = 0;

  /// Called, and awaited, when the server answers 401.
  Future<void> Function()? onUnauthorized;

  bool get hasCookies => _cookies.isNotEmpty;

  Future<void> restoreCookies() async {
    final saved = await _storage.read(key: 'cookies');
    if (saved != null) {
      _cookies.addAll(Map<String, String>.from(jsonDecode(saved) as Map));
    }
  }

  Future<void> clearCookies() async {
    _clears++;
    _cookies.clear();
    await _storage.delete(key: 'cookies');
  }

  /// Removes a cookie and says whether it was there.
  Future<bool> takeCookie(String name) async {
    final found = _cookies.remove(name) != null;
    await _saveCookies();
    return found;
  }

  Future<http.Response> get(String path) => _send('GET', path);

  /// A JSON list, as sent. Throws when it cannot be read.
  Future<List<dynamic>> getJsonList(String path) async {
    final response = await get(path);
    if (response.statusCode != 200) throw http.ClientException(path);
    return jsonDecode(utf8.decode(response.bodyBytes)) as List;
  }

  /// [rejected] is awaited on a 401, before the session is ended.
  Future<http.Response> post(
    String path,
    Map<String, Object?> body, {
    Future<void> Function()? rejected,
  }) => _send('POST', path, body, rejected);

  Future<http.Response> put(String path, Map<String, Object?> body) =>
      _send('PUT', path, body);

  Future<http.Response> _send(
    String method,
    String path, [
    Map<String, Object?>? body,
    Future<void> Function()? rejected,
  ]) async {
    final clears = _clears;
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

    final setCookies = clears == _clears
        ? response.headersSplitValues['set-cookie'] ?? const <String>[]
        : const <String>[];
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
    // A cleared session's late answer must not end the one that followed.
    if (response.statusCode == 401 && clears == _clears) {
      await rejected?.call();
      if (clears == _clears) await onUnauthorized?.call();
    }
    return response;
  }

  Future<void> _saveCookies() =>
      _storage.write(key: 'cookies', value: jsonEncode(_cookies));
}
