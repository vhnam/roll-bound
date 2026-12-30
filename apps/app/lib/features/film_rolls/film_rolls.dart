import 'dart:convert';

import 'package:flutter/foundation.dart';

import 'package:rollbound/features/film_rolls/film_roll.dart';
import 'package:rollbound/shared/session/session.dart';

/// The account's film rolls, as last read from the server.
class FilmRolls extends ChangeNotifier {
  FilmRolls(this._session);

  final Session _session;
  bool _disposed = false;

  /// Newest first. Null until a read succeeds, which is not the same as empty.
  List<FilmRoll>? all;
  bool fetching = false;

  /// False when the read failed; the rolls read before stay.
  Future<bool> load() async {
    fetching = true;
    _notify();
    var read = false;
    try {
      final response = await _session.get('/api/film-rolls');
      if (response.statusCode == 200) {
        all = [
          for (final json
              in jsonDecode(utf8.decode(response.bodyBytes)) as List)
            FilmRoll.fromJson(json as Map<String, dynamic>),
        ]..sort((first, second) => second.createdAt.compareTo(first.createdAt));
        read = true;
      }
    } catch (_) {
      // No connection, or an answer that is not a roll list.
    }
    fetching = false;
    _notify();
    return read;
  }

  void _notify() {
    if (!_disposed) notifyListeners();
  }

  @override
  void dispose() {
    _disposed = true;
    super.dispose();
  }
}
