import 'package:flutter/foundation.dart';

import 'package:rollbound/data/repositories/saved_copy.dart';

/// A list as last read from the server, else the phone's copy of it.
class CopiedList<T> {
  CopiedList(this._fetch, this._saved, this._notify, {this._order});

  final Future<List<T>> Function() _fetch;
  final Copied<T>? Function() _saved;
  final VoidCallback _notify;
  final Comparator<T>? _order;
  List<T>? _list;
  DateTime? _savedAt;
  bool _fetching = false;

  /// Null until the server or the copy gives one, which is not the same as empty.
  List<T>? get list => _list;

  /// When [list] was read, while it is the phone's copy.
  DateTime? get savedAt => _savedAt;

  bool get fetching => _fetching;

  /// False when the server could not be read. The copy then shows, as another
  /// reader may have replaced it since [list] was read.
  Future<bool> load() async {
    // What the phone keeps shows while the server is asked.
    if (_list == null) _takeSaved();
    _fetching = true;
    // Told after a gap, as a screen asks while it is being built.
    await null;
    _notify();
    var read = false;
    try {
      _list = _sorted(await _fetch());
      _savedAt = null;
      read = true;
    } catch (_) {
      // No connection, or an answer that is not such a list.
      _takeSaved();
    }
    _fetching = false;
    _notify();
    return read;
  }

  /// Without a copy, what was read before stays.
  void _takeSaved() {
    if (_saved() case final kept?) {
      _list = _sorted(kept.list);
      _savedAt = kept.readAt;
    }
  }

  List<T> _sorted(List<T> list) {
    if (_order case final order?) list.sort(order);
    return list;
  }
}
