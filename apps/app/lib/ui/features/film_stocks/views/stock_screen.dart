import 'package:material_ui/material_ui.dart';

import 'package:rollbound/domain/models/film_stock.dart';
import 'package:rollbound/ui/core/design/empty_state.dart';
import 'package:rollbound/ui/core/design/field_row.dart';
import 'package:rollbound/ui/core/design/notice.dart';
import 'package:rollbound/ui/core/design/section.dart';
import 'package:rollbound/ui/core/design/shell.dart';
import 'package:rollbound/ui/core/design/tokens.dart';
import 'package:rollbound/ui/core/format.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';
import 'package:rollbound/ui/core/saved_copy_time.dart';
import 'package:rollbound/ui/features/film_stocks/view_models/stocks_view_model.dart';

void openStock(BuildContext context, StocksViewModel stocks, String id) =>
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => StockScreen(stocks: stocks, id: id),
      ),
    );

/// Everything recorded about one film stock. Nothing is changed here.
class StockScreen extends StatefulWidget {
  const StockScreen({super.key, required this.stocks, required this.id});

  final StocksViewModel stocks;
  final String id;

  @override
  State<StockScreen> createState() => _StockScreenState();
}

class _StockScreenState extends State<StockScreen> {
  FilmStock? _stock;

  /// When [_stock] was read, while it is the phone's copy.
  DateTime? _savedAt;
  bool _failed = false;

  @override
  void initState() {
    super.initState();
    _stock = widget.stocks.find(widget.id);
    if (_stock != null) _savedAt = widget.stocks.savedAt;
    if (_stock == null) _fetch();
  }

  Future<void> _fetch() async {
    setState(() => _failed = false);
    final found = await widget.stocks.fetch(widget.id);
    if (!mounted) return;
    setState(() {
      _stock = found?.stock;
      _savedAt = found?.savedAt;
      _failed = found == null;
    });
  }

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    final stock = _stock;
    return Scaffold(
      appBar: AppBar(),
      body: PageBody(
        child: stock != null
            ? _details(context, text, stock)
            : Center(
                child: _failed
                    ? EmptyState(
                        key: const Key('stock-failed'),
                        icon: Icons.cloud_off_outlined,
                        title: text.stockFailed,
                        description: text.connectionNeeded,
                        action: FilledButton(
                          key: const Key('stock-retry'),
                          onPressed: _fetch,
                          child: Text(text.retry),
                        ),
                      )
                    : const CircularProgressIndicator(),
              ),
      ),
    );
  }

  Widget _details(
    BuildContext context,
    AppLocalizations text,
    FilmStock stock,
  ) {
    final theme = Theme.of(context);
    Widget field(String name, String label, String value, Widget child) =>
        FieldRow(
          key: Key('field-$name'),
          label: label,
          stacked: FieldRow.isLong(value),
          child: child,
        );
    Widget words(String name, String label, String value) =>
        field(name, label, value, Text(value));
    // Names only for one or two recommendations, as on the web.
    final processes = [
      for (final (:process, :shootingIso) in stock.processes)
        [
          text.processName(selectKey(process)),
          if (stock.processes.length > 2 && shootingIso != null)
            'ISO $shootingIso',
        ].join(' · '),
    ];
    final original = stock.originalStock;
    return ListView(
      key: const Key('stock-details'),
      padding: const EdgeInsets.all(Space.lg),
      children: [
        SavedCopyTime(_savedAt),
        // Not in the app bar, which cuts a long title off.
        Semantics(
          header: true,
          child: Text(
            '${stock.brand} ${stock.name}',
            style: theme.textTheme.headlineSmall,
          ),
        ),
        const SizedBox(height: Space.md),
        if (stock.archived) ...[
          Notice(
            key: const Key('stock-archived'),
            child: Text(
              stock.personal ? text.youArchivedStock : text.stockWasArchived,
            ),
          ),
          const SizedBox(height: Space.md),
        ],
        Section(
          title: text.filmStock,
          divided: true,
          children: [
            if (stock.manufacturer case final maker?)
              words('manufacturer', text.manufacturer, maker),
            if (original != null)
              FieldRow(
                key: const Key('field-originalStock'),
                label: text.originalStock,
                onTap: () => openStock(context, widget.stocks, original.id),
                child: Text(original.title),
              ),
            words(
              'filmType',
              text.filmTypeLabel,
              stock.filmType == null
                  ? text.notSet
                  : text.filmType(stock.filmType!),
            ),
            words('boxIso', text.boxIso, stock.boxIso ?? text.notSet),
            if (stock.listedFormats.isNotEmpty)
              words(
                'formats',
                stock.motionPicture ? text.motionFormats : text.stillFormats,
                stock.listedFormats
                    .map((format) => formatLabel(text, format))
                    .join(', '),
              ),
            words(
              'processes',
              text.processRecommendations,
              processes.isEmpty ? text.notSet : processes.join(', '),
            ),
            words(
              'colorBalance',
              text.colorBalance,
              text.colorBalanceName(stock.colorBalance),
            ),
            words(
              'productionStatus',
              text.productionStatus,
              text.productionStatusName(stock.productionStatus),
            ),
            // shortcut: Markdown shown as written, as roll notes are.
            if (stock.description case final description?)
              words('description', text.description, description),
            // shortcut: not opened, which would take a URL launcher.
            if (stock.productWebsite case final website?)
              field(
                'website',
                text.productWebsite,
                website,
                SelectableText(website),
              ),
            words(
              'source',
              text.stockSource,
              stock.personal ? text.mine : text.catalog,
            ),
          ],
        ),
        const SizedBox(height: Space.md),
        Text(
          text.stocksOnWeb,
          style: theme.textTheme.bodyMedium!.copyWith(
            color: theme.colorScheme.onSurfaceVariant,
          ),
        ),
      ],
    );
  }
}
