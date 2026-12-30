import 'package:material_ui/material_ui.dart';

import 'package:rollbound/domain/models/film_roll.dart';
import 'package:rollbound/domain/models/lab.dart';
import 'package:rollbound/domain/models/roll_action.dart';
import 'package:rollbound/ui/core/countries.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';
import 'package:rollbound/ui/features/film_rolls/view_models/rolls_view_model.dart';
import 'package:rollbound/ui/features/film_rolls/views/action_form.dart';
import 'package:rollbound/ui/features/film_rolls/views/roll_widgets.dart';

/// The web's Development by.
enum _Provider { unknown, lab, self }

/// The fields of one processing form, as the photographer sees them.
typedef _Entries = ({
  _Provider provider,
  String? labId,
  String? submissionDate,
  String? process,
  int pushPull,
  String negativeCode,
  String processingNotes,
  String? developedDate,
  String amount,
  String currency,
});

_Entries _recorded(FilmRoll roll) => (
  provider: roll.selfDeveloped
      ? _Provider.self
      : roll.developmentLabId != null
      ? _Provider.lab
      : _Provider.unknown,
  labId: roll.developmentLabId,
  submissionDate: roll.submissionDate,
  process: roll.process,
  pushPull: roll.pushPull,
  negativeCode: roll.negativeCode ?? '',
  processingNotes: roll.processingNotes ?? '',
  developedDate: roll.developedDate,
  amount: roll.processingCost?.amount ?? '',
  currency: roll.processingCost?.currency ?? '',
);

/// Send to lab and Mark developed: the web's one processing form.
class DevelopmentScreen extends StatefulWidget {
  const DevelopmentScreen({
    super.key,
    required this.rolls,
    required this.rollId,
    required this.action,
  });

  final RollsViewModel rolls;
  final String rollId;
  final RollAction action;

  @override
  State<DevelopmentScreen> createState() => _DevelopmentScreenState();
}

class _DevelopmentScreenState extends State<DevelopmentScreen> {
  /// The roll that the untouched fields show.
  late FilmRoll _shown = widget.rolls.roll(widget.rollId)!;
  late final _first = _recorded(_shown);
  late _Provider _provider = _first.provider;
  late String? _labId = _first.labId;
  late String? _submissionDate = _first.submissionDate;
  late String? _process = _first.process;
  late int _pushPull = _first.pushPull;
  late String? _developedDate = _first.developedDate;
  late final _negativeCode = TextEditingController(text: _first.negativeCode);
  late final _notes = TextEditingController(text: _first.processingNotes);
  late final _amount = TextEditingController(text: _first.amount);
  late final _currency = TextEditingController(text: _first.currency);

  bool get _marking => widget.action == RollAction.markDeveloped;

  @override
  void initState() {
    super.initState();
    widget.rolls.addListener(_followRoll);
    widget.rolls.loadLabs();
  }

  @override
  void dispose() {
    widget.rolls.removeListener(_followRoll);
    _negativeCode.dispose();
    _notes.dispose();
    _amount.dispose();
    _currency.dispose();
    super.dispose();
  }

  /// After a change made elsewhere, a field that was not edited takes the new
  /// value, so that saving again does not put the old one back.
  void _followRoll() {
    final latest = widget.rolls.roll(widget.rollId);
    if (latest == null || latest.version == _shown.version) return;
    final was = _recorded(_shown), now = _recorded(latest);
    _shown = latest;
    void follow(TextEditingController field, String old, String next) {
      if (field.text == old) field.text = next;
    }

    setState(() {
      if (_provider == was.provider) _provider = now.provider;
      if (_labId == was.labId) _labId = now.labId;
      if (_submissionDate == was.submissionDate) {
        _submissionDate = now.submissionDate;
      }
      if (_process == was.process) _process = now.process;
      if (_pushPull == was.pushPull) _pushPull = now.pushPull;
      if (_developedDate == was.developedDate) {
        _developedDate = now.developedDate;
      }
      follow(_negativeCode, was.negativeCode, now.negativeCode);
      follow(_notes, was.processingNotes, now.processingNotes);
      follow(_amount, was.amount, now.amount);
      follow(_currency, was.currency, now.currency);
    });
  }

  DevelopmentInput _input() {
    final amount = trimmedOrNull(_amount);
    return DevelopmentInput(
      action: widget.action,
      developmentLabId: _provider == _Provider.lab ? _labId : null,
      selfDeveloped: _provider == _Provider.self,
      submissionDate: _submissionDate,
      process: _process,
      pushPull: _pushPull,
      negativeCode: trimmedOrNull(_negativeCode),
      processingNotes: trimmedOrNull(_notes),
      developedDate: _developedDate,
      processingCost: amount == null
          ? null
          : (amount: amount, currency: _currency.text.trim().toUpperCase()),
    );
  }

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    return ActionForm(
      rolls: widget.rolls,
      rollId: widget.rollId,
      action: widget.action,
      title: _marking ? text.markDeveloped : text.sendToLab,
      saveLabel: _marking ? text.saveAsDeveloped : text.saveAsSent,
      savedMessage: _marking ? text.rollDeveloped : text.rollSentToLab,
      input: _input,
      fields: (context, errorFor) {
        final self = _provider == _Provider.self;
        final lab = widget.rolls.labs
            ?.where((lab) => lab.id == _labId)
            .firstOrNull;
        return [
          DropdownButtonFormField<_Provider>(
            key: const Key('developmentBy'),
            initialValue: _provider,
            isExpanded: true,
            decoration: InputDecoration(
              labelText: text.developmentBy,
              errorText: errorFor('selfDeveloped'),
            ),
            items: [
              _item('by-unknown', _Provider.unknown, text.notRecorded),
              _item('by-lab', _Provider.lab, text.lab),
              _item('by-self', _Provider.self, text.selfDeveloped),
            ],
            onChanged: (provider) => setState(() => _provider = provider!),
          ),
          if (_provider == _Provider.lab) _labChoice(text, errorFor),
          // A recorded value stays in sight, and in the save, for Self too.
          if (!self || _submissionDate != null)
            DateField(
              key: const Key('submissionDate'),
              label: text.submissionDate,
              value: _submissionDate,
              today: widget.rolls.today,
              errorText: errorFor('submissionDate'),
              onChanged: (day) => setState(() => _submissionDate = day),
            ),
          DropdownButtonFormField<String?>(
            key: const Key('process'),
            initialValue: _process,
            isExpanded: true,
            decoration: InputDecoration(
              labelText: text.developmentProcess,
              errorText: errorFor('process'),
            ),
            items: [
              _item('process-none', null, text.notRecorded),
              for (final process in filmProcesses)
                _item(
                  'process-$process',
                  process,
                  text.processName(selectKey(process)),
                ),
            ],
            onChanged: (process) => setState(() => _process = process),
          ),
          if (_provider == _Provider.lab && lab != null)
            _services(context, text, lab),
          DropdownButtonFormField<int>(
            key: const Key('pushPull'),
            initialValue: _pushPull,
            decoration: InputDecoration(
              labelText: text.pushPull,
              // For reference: it never sets the adjustment.
              helperText: switch (_shown.shootingIso) {
                final iso? => '${text.shootingIso}: $iso',
                null => text.shootingIsoNotRecorded,
              },
              errorText: errorFor('pushPull'),
            ),
            items: [
              for (var stops = -3; stops <= 3; stops++)
                _item('stops-$stops', stops, '$stops'),
            ],
            onChanged: (stops) => setState(() => _pushPull = stops!),
          ),
          // The lab attaches it to the returned negative.
          if ((_marking || _shown.negativeCode != null) &&
              (!self || _negativeCode.text.isNotEmpty))
            TextFormField(
              key: const Key('negativeCode'),
              controller: _negativeCode,
              maxLength: 200,
              decoration: InputDecoration(
                labelText: text.negativeCode,
                errorText: errorFor('negativeCode'),
              ),
            ),
          NotesField(
            key: const Key('processingNotes'),
            controller: _notes,
            label: text.processingNotes,
            errorText: errorFor('processingNotes'),
          ),
          // Sending keeps a recorded value, so it stays in sight to be fixed
          // when the server refuses it.
          if (_marking || _shown.developedDate != null)
            DateField(
              key: const Key('developedDate'),
              label: text.developedDate,
              value: _developedDate,
              today: widget.rolls.today,
              errorText: errorFor('developedDate'),
              onChanged: (day) => setState(() => _developedDate = day),
            ),
          if (_marking || _shown.processingCost != null)
            ..._cost(text, errorFor),
        ];
      },
    );
  }

  DropdownMenuItem<T> _item<T>(
    String key,
    T value,
    String label, [
    String? detail,
  ]) {
    final name = Text(label, overflow: TextOverflow.ellipsis);
    return DropdownMenuItem(
      key: Key(key),
      value: value,
      child: detail == null || detail.isEmpty
          ? name
          : Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                name,
                Text(
                  detail,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(context).textTheme.bodySmall,
                ),
              ],
            ),
    );
  }

  Widget _labChoice(
    AppLocalizations text,
    String? Function(String field) errorFor,
  ) {
    final labs = widget.rolls.labs;
    if (labs == null) {
      return FormField<String>(
        key: const Key('labs-unread'),
        // A lab the roll already names can be saved without the list.
        validator: (_) => _labId == null ? text.chooseLab : null,
        builder: (field) => Column(
          children: [
            ChoicesUnread(
              fetching: widget.rolls.fetchingLabs,
              message: text.labsFailed,
              onRetry: widget.rolls.loadLabs,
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
    final choices = labChoices(labs, _shown.developmentLabId);
    final countries =
        countryNames[Localizations.localeOf(context).languageCode]!;
    final places = {
      for (final lab in choices)
        lab.id: [
          lab.city,
          countries[lab.country] ?? lab.country,
        ].nonNulls.join(', '),
    };
    final labels = {
      for (final lab in choices)
        lab.id: _tagged(lab.name, [
          if (lab.personal) text.mine,
          if (lab.permanentlyClosed) text.permanentlyClosed,
          if (lab.archived) text.archived,
        ]),
    };
    // The list leaves out an archived public lab; the roll keeps it.
    if (_shown.developmentLabId case final id? when !labels.containsKey(id)) {
      labels[id] = _tagged(_shown.developmentLabName ?? '', [text.archived]);
    }
    final chosen = labels.containsKey(_labId) ? _labId : null;
    return DropdownButtonFormField<String>(
      key: const Key('developmentLabId'),
      initialValue: chosen,
      isExpanded: true,
      // As tall as a name with its place needs.
      isDense: false,
      itemHeight: null,
      decoration: InputDecoration(
        labelText: text.lab,
        errorText: errorFor('developmentLabId'),
      ),
      validator: (value) => value == null ? text.chooseLab : null,
      items: [
        for (final MapEntry(:key, :value) in labels.entries)
          _item('lab-$key', key, value, places[key]),
      ],
      onChanged: (id) => setState(() => _labId = id),
    );
  }

  String _tagged(String name, List<String> tags) =>
      tags.isEmpty ? name : '$name (${tags.join(', ')})';

  /// The lab's confirmed services, for reference: they never stop a save.
  Widget _services(BuildContext context, AppLocalizations text, Lab lab) {
    final theme = Theme.of(context);
    return Column(
      key: const Key('lab-services'),
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          text.labConfirmed(
            lab.processes
                    ?.map((process) => text.processName(selectKey(process)))
                    .join(', ') ??
                text.developmentNotRecorded,
            text.serviceAnswer(lab.pushPull),
          ),
          style: theme.textTheme.bodySmall,
        ),
        if (_process != null && lab.processes?.contains(_process) != true)
          Text(
            text.notConfirmed,
            key: const Key('not-confirmed'),
            style: theme.textTheme.bodySmall!.copyWith(
              fontWeight: FontWeight.bold,
            ),
          ),
      ],
    );
  }

  List<Widget> _cost(
    AppLocalizations text,
    String? Function(String field) errorFor,
  ) {
    String? both(TextEditingController other, String value) =>
        value.isEmpty && other.text.trim().isNotEmpty ? text.costBoth : null;
    return [
      TextFormField(
        key: const Key('costAmount'),
        controller: _amount,
        keyboardType: const TextInputType.numberWithOptions(decimal: true),
        decoration: InputDecoration(
          labelText: text.processingCost,
          errorText:
              errorFor('processingCost') ?? errorFor('processingCost.amount'),
          errorMaxLines: 3,
        ),
        validator: (value) {
          final amount = value!.trim();
          // A comma is not read as a decimal point: it may group thousands.
          return both(_currency, amount) ??
              (amount.isEmpty || RegExp(r'^\d+(\.\d+)?$').hasMatch(amount)
                  ? null
                  : text.amountFormat);
        },
      ),
      TextFormField(
        key: const Key('costCurrency'),
        controller: _currency,
        textCapitalization: TextCapitalization.characters,
        decoration: InputDecoration(
          labelText: text.currency,
          hintText: text.currencyHint,
          errorText: errorFor('processingCost.currency'),
          errorMaxLines: 3,
        ),
        validator: (value) {
          final code = value!.trim();
          return both(_amount, code) ??
              (code.isEmpty || RegExp(r'^[A-Za-z]{3}$').hasMatch(code)
                  ? null
                  : text.currencyFormat);
        },
      ),
    ];
  }
}
