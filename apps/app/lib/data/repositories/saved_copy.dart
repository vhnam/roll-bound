import 'package:rollbound/data/services/api_client.dart';
import 'package:rollbound/data/services/local_store.dart';

/// A list from the phone's copy, and when the server answered it.
typedef Copied<T> = ({List<T> list, DateTime readAt});

/// The lists that the phone keeps a copy of.
enum Collection { rolls, cameras, lenses, stocks, labs, scanners }

class _Account {
  _Account(this.id, this.collections);

  final String id;

  /// By name: the server's JSON as received, and when.
  final Map<String, dynamic> collections;

  /// The latest read asked of each.
  final reads = <Collection, Future<List<dynamic>>>{};
}

/// The phone's copy of the signed-in account's lists.
class SavedCopy {
  SavedCopy({required this._api, required this._store, required this._now});

  final ApiClient _api;
  final LocalStore _store;
  final DateTime Function() _now;
  _Account? _account;
  int _closes = 0;

  Future<void> open(String accountId) async {
    if (_account?.id == accountId) return;
    final closes = _closes;
    Map<String, dynamic>? kept;
    try {
      kept = await _store.read(accountId);
    } catch (_) {
      // A copy that cannot be reached must not stop the signed-in app.
    }
    if (closes != _closes) return;
    final collections = kept?['collections'];
    _account = _Account(accountId, {
      if (collections is Map<String, dynamic>) ...collections,
    });
  }

  /// Stops reading and writing, until the next [open].
  void close() {
    _closes++;
    _account = null;
  }

  Future<void> remove() {
    close();
    return _store.clear();
  }

  bool has(Collection name) => _account?.collections[name.name] != null;

  /// The list at [path], read from the server and kept as [name]. Throws when it
  /// cannot be read, and what was kept stays.
  Future<List<T>> fetch<T>(
    Collection name,
    String path,
    T Function(Map<String, dynamic> json) fromJson,
  ) async {
    final account = _account;
    final asked = _api.getJsonList(path);
    account?.reads[name] = asked;
    var read = asked;
    // A read that a later one overtook is dropped: its caller gets the later
    // one's answer.
    while (true) {
      await read.then<void>((_) {}, onError: (_) {});
      final latest = account?.reads[name] ?? read;
      if (latest == read) break;
      read = latest;
    }
    final items = await read;
    final list = listFromJson(items, fromJson);
    // The session may have ended while the server answered.
    if (read != asked || account == null || account != _account) return list;
    account.collections[name.name] = {
      'readAt': _now().toUtc().toIso8601String(),
      'items': items,
    };
    try {
      await _store.write(account.id, {'collections': account.collections});
    } catch (_) {
      // The list is read all the same; only the copy is behind.
    }
    return list;
  }

  /// Null when [name] was never read, or its copy cannot be.
  Copied<T>? saved<T>(
    Collection name,
    T Function(Map<String, dynamic> json) fromJson,
  ) {
    try {
      final kept = _account!.collections[name.name] as Map<String, dynamic>;
      return (
        list: listFromJson(kept['items'] as List, fromJson),
        readAt: DateTime.parse(kept['readAt'] as String),
      );
    } catch (_) {
      return null;
    }
  }
}
