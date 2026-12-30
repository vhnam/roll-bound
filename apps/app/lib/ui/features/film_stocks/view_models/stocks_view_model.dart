import 'package:flutter/foundation.dart';

import 'package:rollbound/data/repositories/film_roll_repository.dart';
import 'package:rollbound/domain/models/film_stock.dart';

/// The tabs of the Stocks screen, in order.
const stockTabs = ['all', 'catalog', 'mine', 'archived'];

/// The film stocks as last read.
class StocksViewModel extends ChangeNotifier {
  StocksViewModel({required this._repository});

  final FilmRollRepository _repository;
  List<FilmStock>? _all;
  bool _fetching = false;
  bool _disposed = false;

  /// Null until a read succeeds, which is not the same as empty.
  bool get read => _all != null;
  bool get fetching => _fetching;

  /// Ordered by title. Archived stocks are only the account's own, under
  /// “archived”.
  List<FilmStock> inTab(String tab) => [
    for (final stock in _all ?? const <FilmStock>[])
      if (switch (tab) {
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
