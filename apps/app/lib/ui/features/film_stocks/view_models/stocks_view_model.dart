import 'package:flutter/foundation.dart';

import 'package:rollbound/data/repositories/film_stock_repository.dart';
import 'package:rollbound/domain/models/film_stock.dart';

/// The tabs of the Stocks screen, in order.
const stockTabs = ['all', 'catalog', 'mine', 'archived'];

/// The film stocks as last read, and the search over them.
class StocksViewModel extends ChangeNotifier {
  StocksViewModel({required this._repository});

  final FilmStockRepository _repository;
  List<FilmStock>? _all;
  bool _fetching = false;
  DateTime? _savedAt;
  String _search = '';
  bool _disposed = false;

  /// Null until a read succeeds, which is not the same as empty.
  bool get read => _all != null;
  bool get fetching => _fetching;

  /// When the stocks were read, while they are the phone's copy.
  DateTime? get savedAt => _savedAt;

  String get search => _search;

  set search(String value) {
    _search = value;
    _notify();
  }

  /// One of the stocks already read, else null.
  FilmStock? find(String id) =>
      _all?.where((stock) => stock.id == id).firstOrNull;

  /// One stock that is not in the list, from the server, else from the phone's
  /// copy. Null when neither has it.
  Future<({FilmStock stock, DateTime? savedAt})?> fetch(String id) async {
    try {
      return (stock: await _repository.fetch(id), savedAt: null);
    } catch (_) {
      final kept = _repository.saved();
      final stock = kept?.list.where((stock) => stock.id == id).firstOrNull;
      return stock == null ? null : (stock: stock, savedAt: kept!.readAt);
    }
  }

  /// Those that match the search, ordered by title. Archived stocks are only the account's own, under
  /// “archived”.
  List<FilmStock> inTab(String tab) => [
    for (final stock in _all ?? const <FilmStock>[])
      if (stock.matches(_search) &&
          switch (tab) {
            'catalog' => !stock.personal && !stock.archived,
            'mine' => stock.personal && !stock.archived,
            'archived' => stock.personal && stock.archived,
            _ => !stock.archived,
          })
        stock,
  ];

  /// False when the stocks could not be read; what was read before stays.
  Future<bool> load() async {
    if (_all == null) {
      if (_repository.saved() case final kept?) {
        _all = kept.list..sort(_byTitle);
        _savedAt = kept.readAt;
      }
    }
    _fetching = true;
    _notify();
    var read = false;
    try {
      _all = await _repository.fetchAll()
        ..sort(_byTitle);
      _savedAt = null;
      read = true;
    } catch (_) {
      // No connection, or an answer that is not a stock list.
      _savedAt = _repository.saved()?.readAt;
    }
    _fetching = false;
    _notify();
    return read;
  }

  static int _byTitle(FilmStock first, FilmStock second) {
    String title(FilmStock stock) =>
        '${stock.brand} ${stock.name}'.toLowerCase();
    final order = title(first).compareTo(title(second));
    return order != 0 ? order : first.id.compareTo(second.id);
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
