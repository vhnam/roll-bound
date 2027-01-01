import 'package:intl/intl.dart';
import 'package:material_ui/material_ui.dart';

import 'package:rollbound/ui/core/format.dart';
import 'package:rollbound/ui/core/design/app_select.dart';
import 'package:rollbound/ui/core/design/tokens.dart';
import 'package:rollbound/ui/core/design/labeled.dart';
import 'package:rollbound/domain/models/film_stock.dart';
import 'package:rollbound/domain/models/new_id.dart';
import 'package:rollbound/domain/models/new_rolls.dart';
import 'package:rollbound/domain/models/roll_action.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';
import 'package:rollbound/ui/features/film_rolls/view_models/rolls_view_model.dart';
import 'package:rollbound/ui/features/film_rolls/views/added_screen.dart';
import 'package:rollbound/ui/features/film_rolls/views/form_fields.dart';
import 'package:rollbound/ui/features/film_rolls/views/roll_widgets.dart';
import 'package:rollbound/ui/features/film_rolls/views/save_form.dart';

/// Records newly bought film as rolls In stock.
class AddRollsScreen extends StatefulWidget {
  const AddRollsScreen({super.key, required this.rolls});

  final RollsViewModel rolls;

  @override
  State<AddRollsScreen> createState() => _AddRollsScreenState();
}

class _AddRollsScreenState extends State<AddRollsScreen> {
  final _search = TextEditingController();
  final _searchFocus = FocusNode();
  final _quantity = TextEditingController(text: '1');
  final _capacity = TextEditingController();
  final _year = TextEditingController();
  final _source = TextEditingController();
  final _price = TextEditingController();
  final _currency = TextEditingController();
  List<String> _lastIds = const [];
  String _sentTitle = '';
  FilmStock? _stock;
  String? _format;
  int? _month;

  @override
  void initState() {
    super.initState();
    widget.rolls.loadStocks();
  }

  @override
  void dispose() {
    for (final controller in [
      _search,
      _quantity,
      _capacity,
      _year,
      _source,
      _price,
      _currency,
    ]) {
      controller.dispose();
    }
    _searchFocus.dispose();
    super.dispose();
  }

  String _label(AppLocalizations text, FilmStock stock) =>
      '${stock.brand} ${stock.name}${stock.personal ? ' (${text.mine})' : ''}';

  /// Keeps the format only when the new stock has it.
  void _choose(FilmStock? stock) => setState(() {
    _stock = stock;
    if (stock == null) return;
    if (!stock.formats.contains(_format)) {
      _format = stock.formats.length == 1 ? stock.formats.first : null;
    }
  });

  NewRolls _input() {
    final quantity = int.parse(_quantity.text.trim());
    return NewRolls(
      ids: List.generate(quantity, (_) => newId()),
      filmStockId: _stock!.id,
      format: _format!,
      exposureCapacity: int.tryParse(_capacity.text.trim()),
      expiryYear: int.tryParse(_year.text.trim()),
      expiryMonth: _month,
      source: trimmedOrNull(_source),
      purchasePrice: MoneyFields.read(_price, _currency),
    );
  }

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    final months = DateFormat.MMMM(
      Localizations.localeOf(context).languageCode,
    );
    return SaveForm(
      rolls: widget.rolls,
      title: text.addRolls,
      saveLabel: text.addRolls,
      savedAt: () => widget.rolls.stocksSavedAt,
      request: () {
        final input = _input();
        final stock = _stock!;
        // As sent: the fields stay editable during the save.
        _sentTitle = stockTitle(text, stock.brand, stock.name, _format!);
        _lastIds = input.ids;
        return () => widget.rolls.add(input, stock);
      },
      onSaved: (context) {
        if (widget.rolls.changeStopped case final problem?) {
          final messenger = ScaffoldMessenger.of(context);
          Navigator.of(context).pop();
          messenger.showSnackBar(
            SnackBar(
              content: Text(
                problem == ActionProblem.unconfirmed
                    ? text.addUncertain
                    : text.changeWasRefused,
              ),
            ),
          );
          return;
        }
        Navigator.of(context).pushReplacement(
          MaterialPageRoute<void>(
            builder: (_) => AddedScreen(
              rolls: widget.rolls,
              ids: _lastIds,
              title: _sentTitle,
            ),
          ),
        );
      },
      fields: (context, errorFor) => [
        _stockField(text, errorFor('filmStockId')),
        // A new stock starts the field again, with its own formats.
        KeyedSubtree(
          key: ValueKey(_stock?.id),
          child: Labeled(
            label: text.format,
            child: AppSelect<String>(
              key: const Key('format'),
              initialValue: _format,
              decoration: InputDecoration(
                hintText: text.formatPlaceholder,
                errorText: errorFor('format'),
              ),
              validator: (value) => value == null ? text.chooseFormat : null,
              items: [
                for (final format in _stock?.formats ?? const <String>[])
                  DropdownMenuItem(
                    key: Key('format-$format'),
                    value: format,
                    child: Text(formatLabel(text, format)),
                  ),
              ],
              onChanged: (format) => setState(() => _format = format),
            ),
          ),
        ),
        NumberField(
          key: const Key('quantity'),
          controller: _quantity,
          label: text.quantity,
          placeholder: text.quantityPlaceholder,
          min: 1,
          max: 100,
          required: true,
          errorText: errorFor('ids'),
        ),
        NumberField(
          key: const Key('exposureCapacity'),
          controller: _capacity,
          label: text.exposureCapacity,
          placeholder: text.framesPlaceholder,
          min: 1,
          max: 999,
          errorText: errorFor('exposureCapacity'),
        ),
        if (_format == '135')
          Wrap(
            spacing: Space.sm,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              Text(text.fillWith),
              for (final capacity in const [12, 24, 27, 36])
                ActionChip(
                  key: Key('capacity-$capacity'),
                  label: Text('$capacity'),
                  onPressed: () => _capacity.text = '$capacity',
                ),
            ],
          ),
        if (_format == '120') Text(text.capacity120Help),
        NumberField(
          key: const Key('expiryYear'),
          controller: _year,
          label: text.expiryYear,
          placeholder: text.expiryYearPlaceholder,
          min: 1,
          max: 9999,
          errorText: errorFor('expiryYear'),
        ),
        Labeled(
          label: text.expiryMonth,
          child: AppSelect<int?>(
            key: const Key('expiryMonth'),
            initialValue: _month,
            decoration: InputDecoration(errorText: errorFor('expiryMonth')),
            validator: (month) => month != null && _year.text.trim().isEmpty
                ? text.expiryYearRequired
                : null,
            items: [
              DropdownMenuItem(
                key: const Key('month-none'),
                child: Text(text.notRecorded),
              ),
              for (var month = 1; month <= 12; month++)
                DropdownMenuItem(
                  key: Key('month-$month'),
                  value: month,
                  child: Text(months.format(DateTime(2000, month))),
                ),
            ],
            onChanged: (month) => setState(() => _month = month),
          ),
        ),
        Labeled(
          label: text.source,
          child: TextFormField(
            key: const Key('source'),
            controller: _source,
            maxLength: 200,
            decoration: InputDecoration(
              hintText: text.sourcePlaceholder,
              errorText: errorFor('source'),
            ),
          ),
        ),
        MoneyFields(
          name: 'purchasePrice',
          label: text.price,
          placeholder: text.pricePlaceholder,
          bothMessage: text.priceBoth,
          amountKey: const Key('price'),
          currencyKey: const Key('currency'),
          amount: _price,
          currency: _currency,
          errorFor: errorFor,
        ),
      ],
    );
  }

  /// A search by name over the stocks that the web offers.
  Widget _stockField(AppLocalizations text, String? refused) {
    final stocks = widget.rolls.stocks;
    if (stocks == null) {
      return FormField<String>(
        validator: (_) => text.chooseStock,
        builder: (field) => Column(
          children: [
            ChoicesUnread(
              fetching: widget.rolls.fetchingStocks,
              message: text.stocksFailed,
              onRetry: widget.rolls.loadStocks,
            ),
            if (field.errorText case final message?)
              Text(
                message,
                style: TextStyle(color: Theme.of(context).colorScheme.error),
              ),
          ],
        ),
      );
    }
    final field = Autocomplete<FilmStock>(
      textEditingController: _search,
      focusNode: _searchFocus,
      displayStringForOption: (stock) => _label(text, stock),
      optionsBuilder: (value) {
        final search = value.text.trim().toLowerCase();
        return stocks.where(
          (stock) =>
              !stock.archived &&
              _label(text, stock).toLowerCase().contains(search),
        );
      },
      onSelected: _choose,
      fieldViewBuilder: (context, controller, focusNode, onSubmitted) =>
          Labeled(
            label: text.filmStock,
            child: TextFormField(
              key: const Key('stock'),
              controller: controller,
              focusNode: focusNode,
              autocorrect: false,
              decoration: InputDecoration(
                prefixIcon: const Icon(Icons.search),
                hintText: text.filmStockPlaceholder,
                errorText: refused,
              ),
              // Edited text is no longer the chosen stock.
              onChanged: (value) {
                if (_stock case final stock?
                    when value != _label(text, stock)) {
                  _choose(null);
                }
              },
              onFieldSubmitted: (_) => onSubmitted(),
              validator: (_) => _stock == null ? text.chooseStock : null,
            ),
          ),
    );
    // Not a helper text, which an error would replace.
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: Space.xs,
      children: [
        field,
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: Space.lg),
          child: Text(
            text.stockHelp,
            style: Theme.of(context).textTheme.bodySmall,
          ),
        ),
      ],
    );
  }
}
