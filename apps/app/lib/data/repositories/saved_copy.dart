import 'package:rollbound/data/services/api_client.dart';
import 'package:rollbound/data/services/local_store.dart';

/// A list from the phone's copy, and when the server answered it.
typedef Copied<T> = ({List<T> list, DateTime readAt});

/// The lists that the phone keeps a copy of.
enum Collection { rolls, cameras, lenses, stocks, labs, scanners }

/// A change not yet confirmed by the server: its `id`, the `body` to send,
/// whether it was `attempted`, and the `problem` that stops it from being sent
/// or applied, if any. An action has its `rollId`; an add has the `stock` chosen
/// and when it was recorded, `createdAt`. `titles` names the gear or stock
/// chosen, by ID.
typedef Change = Map<String, dynamic>;

class _Account {
  _Account(this.id, this.collections, this.pending, {required this.unreadable});

  final String id;

  /// By name: the server's JSON as received, and when.
  final Map<String, dynamic> collections;

  /// Oldest first. Replaced, never changed in place.
  List<Change> pending;

  /// What the phone keeps cannot be read, so nothing is written over it.
  final bool unreadable;

  Map<String, Object?> get content => {
    'collections': {...collections},
    'pending': pending,
  };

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
  Future<bool> _writing = Future.value(true);

  DateTime get now => _now();

  /// Changes with the account opened, so that late answers can be dropped.
  Object? get session => _account;

  /// Whether what the phone keeps, pending changes too, cannot be read.
  bool get unreadable => _account?.unreadable ?? false;

  List<Change> get pending => _account?.pending ?? const [];

  /// Opens the account's copy. Returns how many unsent changes of another
  /// account are kept instead, and then nothing is opened.
  Future<int> open(String accountId) async {
    if (_account?.id == accountId) return 0;
    final closes = _closes;
    var collections = <String, dynamic>{};
    var pending = <Change>[];
    var unreadable = false;
    var others = 0;
    try {
      var kept = await _store.read();
      if (kept != null && kept['accountId'] != accountId) {
        others = (kept['pending'] as List?)?.length ?? 0;
        kept = null;
      }
      if (kept?['collections'] case final Map<String, dynamic> found) {
        collections = {...found};
      }
      pending = [
        for (final change in (kept?['pending'] ?? const []) as List)
          _readChange(change as Change),
      ];
    } on OutdatedStore catch (kept) {
      if (kept.accountId == accountId) {
        unreadable = true;
      } else {
        others = kept.unsent;
      }
    } catch (_) {
      // It must not stop the signed-in app.
      unreadable = true;
    }
    if (closes != _closes) return 0;
    _account = others > 0
        ? null
        : _Account(accountId, collections, pending, unreadable: unreadable);
    return others;
  }

  Change _readChange(Change change) {
    if (change
        case {
              'id': String _,
              'rollId': String _,
              'body': {'action': String _, 'expectedVersion': int _},
              'attempted': bool _,
            } ||
            {
              'id': String _,
              'body': {
                'ids': List _,
                'filmStockId': String _,
                'format': String _,
              },
              'stock': Map _,
              'createdAt': String _,
              'attempted': bool _,
            }) {
      return change;
    }
    throw const FormatException('pending change');
  }

  /// Replaces all that is kept, another account's too, with nothing.
  Future<void> replaceAll(String accountId) =>
      _store.write(accountId, const {});

  /// Keeps [change] after the others, and only once it is written is it among
  /// [pending]. False when it cannot be.
  Future<bool> addPending(Change change) async {
    final account = _account;
    if (account == null) return false;
    return _write(account, edit: (pending) => [...pending, change]);
  }

  /// Replaces the pending changes with what [edit] makes of them, and only once
  /// that is written. False when it cannot be, and then they stay as they are.
  /// [edit] must give the same for the same, as it is asked again after the
  /// write.
  Future<bool> editPending(
    List<Change> Function(List<Change> pending) edit,
  ) async {
    final account = _account;
    return account != null && await _write(account, edit: edit);
  }

  /// Puts [change] in the place of the one with its ID. False when it could not
  /// be written; it still holds until the app is closed.
  Future<bool> updatePending(Change change) async {
    final account = _account;
    if (account == null) return false;
    account.pending = [
      for (final other in account.pending)
        other['id'] == change['id'] ? change : other,
    ];
    return _write(account);
  }

  /// Removes a change and, in the same write, puts the [rolls] that the server
  /// answered into the copy. False when it could not be written.
  Future<bool> removePending(
    String id, [
    List<Map<String, dynamic>> rolls = const [],
  ]) async {
    final account = _account;
    if (account == null) return false;
    account.pending = [
      for (final change in account.pending)
        if (change['id'] != id) change,
    ];
    final kept = account.collections[Collection.rolls.name];
    if (rolls.isNotEmpty && kept is Map<String, dynamic>) {
      final answered = {for (final roll in rolls) roll['id']: roll};
      account.collections[Collection.rolls.name] = {
        ...kept,
        'items': [
          for (final other in kept['items'] as List)
            answered.remove((other as Map)['id']) ?? other,
          ...answered.values,
        ],
      };
    }
    return _write(account);
  }

  /// Writes what is held now, after a write that failed.
  Future<bool> save() async {
    final account = _account;
    return account != null && await _write(account);
  }

  /// One write at a time, so that each holds what the ones before it added.
  Future<bool> _write(
    _Account account, {
    List<Change> Function(List<Change> pending)? edit,
  }) => _writing = _writing.then((_) async {
    // A closed account is never written again: it may have been removed.
    if (account != _account || account.unreadable) return false;
    try {
      await _store.write(account.id, {
        ...account.content,
        if (edit != null) 'pending': edit(account.pending),
      });
    } catch (_) {
      return false;
    }
    if (edit != null) account.pending = edit(account.pending);
    return true;
  });

  /// The server's JSON of the copied [name], by item.
  Iterable<Map<String, dynamic>> items(Collection name) =>
      switch (_account?.collections[name.name]) {
        {'items': final List items} => items.whereType<Map<String, dynamic>>(),
        _ => const [],
      };

  /// Stops reading and writing, until the next [open].
  void close() {
    _closes++;
    _account = null;
  }

  Future<void> remove() {
    close();
    return _store.clear();
  }

  /// Removes what is kept, only when it is [accountId]'s, and says whether it
  /// was. In turn with the writes, so that none lands between.
  Future<bool> removeKeptOf(String accountId) {
    final removal = _writing.then((_) async {
      String? owner;
      try {
        owner = (await _store.read())?['accountId'] as String?;
      } on OutdatedStore catch (kept) {
        owner = kept.accountId;
      }
      if (owner != accountId) return false;
      await _store.clear();
      return true;
    });
    _writing = removal.then((_) => true, onError: (_) => false);
    return removal;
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
    // The list is read all the same when this fails; only the copy is behind.
    await _write(account);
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
