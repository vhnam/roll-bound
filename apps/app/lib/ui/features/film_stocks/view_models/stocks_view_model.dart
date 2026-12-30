import 'package:flutter/foundation.dart';

import 'package:rollbound/data/repositories/film_roll_repository.dart';
import 'package:rollbound/domain/models/film_stock.dart';

/// The tabs of the Stocks screen, in order.
const stockTabs = ['all', 'catalog', 'mine', 'archived'];

/// The film stocks as last read, and the search over them.
class StocksViewModel extends ChangeNotifier {
  StocksViewModel({required this._repository});

  final FilmRollRepository _repository;
  List<FilmStock>? _all;
  bool _fetching = false;
  String _search = '';
  bool _disposed = false;

  /// Null until a read succeeds, which is not the same as empty.
  bool get read => _all != null;
  bool get fetching => _fetching;

  String get search => _search;

  set search(String value) {
    _search = value;
    _notify();
  }

  /// One of the stocks already read, else null.
  FilmStock? find(String id) =>
      _all?.where((stock) => stock.id == id).firstOrNull;

  /// One stock that is not in the list. Null when it cannot be read.
  Future<FilmStock?> fetch(String id) async {
    try {
      return await _repository.fetchStock(id);
    } catch (_) {
      return null;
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
    _fetching = true;
    _notify();
    var read = false;
    try {
      _all = await _repository.fetchStocks()
        ..sort(_byTitle);
      read = true;
    } catch (_) {
      // No connection, or an answer that is not a stock list.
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
