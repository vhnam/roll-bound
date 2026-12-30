import 'package:material_ui/material_ui.dart';

import 'package:rollbound/domain/models/film_stock.dart';
import 'package:rollbound/ui/core/design/app_badge.dart';
import 'package:rollbound/ui/core/design/empty_state.dart';
import 'package:rollbound/ui/core/design/labeled.dart';
import 'package:rollbound/ui/core/design/section.dart';
import 'package:rollbound/ui/core/design/tokens.dart';
import 'package:rollbound/ui/core/format.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';
import 'package:rollbound/ui/features/film_stocks/view_models/stocks_view_model.dart';
import 'package:rollbound/ui/features/film_stocks/views/stock_screen.dart';

/// The catalog and the account's own film stocks, in source tabs, by brand.
class StocksScreen extends StatefulWidget {
  const StocksScreen({
    super.key,
    required this.stocks,
    required this.accountButton,
  });

  final StocksViewModel stocks;
  final Widget accountButton;

  @override
  State<StocksScreen> createState() => _StocksScreenState();
}

class _StocksScreenState extends State<StocksScreen> {
  final _search = TextEditingController();
  StocksViewModel get stocks => widget.stocks;

  @override
  void initState() {
    super.initState();
    _search.addListener(() => stocks.search = _search.text);
  }

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    return DefaultTabController(
      length: stockTabs.length,
      child: ListenableBuilder(
        listenable: stocks,
        builder: (context, _) => Scaffold(
          appBar: AppBar(
            title: Text(text.filmStocks),
            actions: [widget.accountButton],
            bottom: !stocks.read
                ? null
                : TabBar(
                    isScrollable: true,
                    tabAlignment: TabAlignment.start,
                    tabs: [
                      for (final tab in stockTabs)
                        Tab(
                          key: Key('stocks-tab-$tab'),
                          child: Row(
                            children: [
                              Text(switch (tab) {
                                'catalog' => text.catalog,
                                'mine' => text.mine,
                                'archived' => text.archived,
                                _ => text.allRolls,
                              }),
                              const SizedBox(width: Space.sm),
                              Text(
                                '${stocks.inTab(tab).length}',
                                key: Key('stocks-count-$tab'),
                              ),
                            ],
                          ),
                        ),
                    ],
                  ),
          ),
          body: SafeArea(
            child: !stocks.read
                ? _unread(text)
                : Column(
                    children: [
                      _searchField(text),
                      Expanded(
                        child: TabBarView(
                          children: [
                            for (final tab in stockTabs)
                              _list(context, text, tab),
                          ],
                        ),
                      ),
                    ],
                  ),
          ),
        ),
      ),
    );
  }

  Widget _unread(AppLocalizations text) => Center(
    child: stocks.fetching
        ? const CircularProgressIndicator(key: Key('stocks-loading'))
        : EmptyState(
            key: const Key('stocks-failed'),
            icon: Icons.cloud_off_outlined,
            title: text.stocksFailed,
            action: FilledButton(
              key: const Key('stocks-retry'),
              onPressed: stocks.load,
              child: Text(text.retry),
            ),
          ),
  );

  Widget _searchField(AppLocalizations text) => Padding(
    padding: const EdgeInsets.fromLTRB(Space.lg, Space.md, Space.lg, 0),
    child: FieldText(
      child: TextField(
        key: const Key('stocks-search'),
        controller: _search,
        textInputAction: TextInputAction.search,
        autocorrect: false,
        decoration: InputDecoration(
          hintText: text.searchStocks,
          prefixIcon: const Icon(Icons.search),
          suffixIcon: stocks.search.isEmpty
              ? null
              : IconButton(
                  tooltip: text.clearSearch,
                  icon: const Icon(Icons.close),
                  onPressed: _search.clear,
                ),
        ),
      ),
    ),
  );

  Widget _list(BuildContext context, AppLocalizations text, String tab) {
    final brands = <String, List<FilmStock>>{};
    for (final stock in stocks.inTab(tab)) {
      (brands[stock.brand.toLowerCase()] ??= []).add(stock);
    }
    return RefreshIndicator(
      onRefresh: () async {
        final messenger = ScaffoldMessenger.of(context);
        if (await stocks.load()) return;
        messenger.showSnackBar(
          SnackBar(
            key: const Key('refresh-failed'),
            content: Text(text.stocksFailed),
          ),
        );
      },
      child: ListView(
        key: Key('stocks-$tab'),
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(Space.lg),
        children: [
          if (brands.isEmpty) _empty(text, tab),
          for (final group in brands.values)
            Section(
              title: _heading(group),
              divided: true,
              children: [for (final stock in group) _row(context, text, stock)],
            ),
        ],
      ),
    );
  }

  Widget _empty(AppLocalizations text, String tab) {
    if (stocks.search.trim().isNotEmpty) {
      return EmptyState(
        key: const Key('stocks-none'),
        icon: Icons.search_off,
        title: text.noStocksFound,
        action: OutlinedButton(
          key: const Key('stocks-clear'),
          onPressed: _search.clear,
          child: Text(text.clearSearch),
        ),
      );
    }
    final (title, description) = switch (tab) {
      'catalog' => (text.noCatalogStocks, text.catalogStocksLater),
      'mine' => (text.noOwnStocks, text.addStocksOnWeb),
      'archived' => (text.noArchivedStocks, text.archivedStocksLater),
      _ => (text.noStocks, text.addStocksOnWeb),
    };
    return EmptyState(
      key: const Key('stocks-empty'),
      icon: Icons.local_movies_outlined,
      title: title,
      description: description,
    );
  }

  /// The brand, with the maker when every stock in it has the same other one.
  String _heading(List<FilmStock> group) {
    final FilmStock(:brand, :manufacturer) = group.first;
    final shared =
        manufacturer != null &&
        manufacturer != brand &&
        group.every((stock) => stock.manufacturer == manufacturer);
    return shared ? '$brand · $manufacturer' : brand;
  }

  Widget _row(BuildContext context, AppLocalizations text, FilmStock stock) {
    // Still formats are tagged only beside motion-picture ones.
    final formats = [
      for (final format in stock.listedFormats)
        stock.motionPicture
            ? text.cineFormat(formatLabel(text, format))
            : formatLabel(text, format),
    ];
    return ListTile(
      key: Key('stock-${stock.id}'),
      title: Text(stock.name),
      onTap: () => openStock(context, stocks, stock.id),
      subtitle: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            [
              'ISO ${stock.boxIso ?? text.notSet}',
              stock.filmType == null
                  ? text.notSet
                  : text.filmType(stock.filmType!),
            ].join(' · '),
          ),
          if (formats.isNotEmpty) Text(formats.join(', ')),
          if (stock.personal || stock.archived || stock.discontinued) ...[
            const SizedBox(height: Space.xs),
            Wrap(
              spacing: Space.sm,
              runSpacing: Space.xs,
              children: [
                if (stock.personal) AppBadge(text.mine),
                if (stock.archived)
                  AppBadge(text.archived, tone: BadgeTone.outline),
                if (stock.discontinued)
                  AppBadge(text.discontinued, tone: BadgeTone.warning),
              ],
            ),
          ],
        ],
      ),
    );
  }
}
