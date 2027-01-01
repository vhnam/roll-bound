import 'package:flutter/foundation.dart';

import 'package:rollbound/data/repositories/film_stock_repository.dart';
import 'package:rollbound/domain/models/film_stock.dart';
import 'package:rollbound/ui/core/copied_list.dart';

/// The tabs of the Stocks screen, in order.
const stockTabs = ['all', 'catalog', 'mine', 'archived'];

/// The film stocks as last read, and the search over them.
class StocksViewModel extends ChangeNotifier {
  StocksViewModel({required this._repository});

  final FilmStockRepository _repository;
  late final _stocks = CopiedList<FilmStock>(
    _repository.fetchAll,
    _repository.saved,
    _notify,
    order: _byTitle,
  );
  String _search = '';
  bool _disposed = false;

  /// Null until a read succeeds, which is not the same as empty.
  bool get read => _stocks.list != null;
  bool get fetching => _stocks.fetching;

  /// When the stocks were read, while they are the phone's copy.
  DateTime? get savedAt => _stocks.savedAt;

  String get search => _search;

  set search(String value) {
    _search = value;
    _notify();
  }

  /// One of the stocks already read, else null.
  FilmStock? find(String id) =>
      _stocks.list?.where((stock) => stock.id == id).firstOrNull;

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
    for (final stock in _stocks.list ?? const <FilmStock>[])
      if (stock.matches(_search) &&
          switch (tab) {
            'catalog' => !stock.personal && !stock.archived,
            'mine' => stock.personal && !stock.archived,
            'archived' => stock.personal && stock.archived,
            _ => !stock.archived,
          })
        stock,
  ];

  /// False when the stocks could not be read; the copy, or what was read
  /// before, stays.
  Future<bool> load() => _stocks.load();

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
