import 'package:material_ui/material_ui.dart';

import 'package:rollbound/ui/core/format.dart';
import 'package:rollbound/ui/core/design/app_select.dart';
import 'package:rollbound/ui/core/design/date_field.dart';
import 'package:rollbound/ui/core/design/labeled.dart';
import 'package:rollbound/domain/models/film_roll.dart';
import 'package:rollbound/domain/models/lab.dart';
import 'package:rollbound/domain/models/roll_action.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';
import 'package:rollbound/ui/features/film_rolls/view_models/rolls_view_model.dart';
import 'package:rollbound/ui/features/film_rolls/views/action_form.dart';
import 'package:rollbound/ui/features/film_rolls/views/form_fields.dart';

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
    // A change not yet sent is no change made elsewhere: were it refused, the
    // entries would go back with it.
    if (latest == null ||
        latest.version == _shown.version ||
        widget.rolls.unsent(widget.rollId)) {
      return;
    }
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
      processingCost: MoneyFields.read(_amount, _currency),
    );
  }

  String? _developedRule(AppLocalizations text) {
    final developed = _developedDate, sent = _submissionDate;
    if (developed == null) return null;
    if (sent != null && developed.compareTo(sent) < 0) {
      return text.developedBeforeSubmitted;
    }
    final scans = widget.rolls.roll(widget.rollId)!.scans;
    return scans.any((scan) => (scan.scanDate?.compareTo(developed) ?? 0) < 0)
        ? text.developedAfterScan
        : null;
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
      choicesReadAt: () => [widget.rolls.labsSavedAt],
      fields: (context, errorFor) {
        final self = _provider == _Provider.self;
        final lab = widget.rolls.labs
            ?.where((lab) => lab.id == _labId)
            .firstOrNull;
        return [
          Labeled(
            label: text.developmentBy,
            child: AppSelect<_Provider>(
              key: const Key('developmentBy'),
              initialValue: _provider,
              decoration: InputDecoration(errorText: errorFor('selfDeveloped')),
              items: [
                choiceItem(
                  context,
                  'by-unknown',
                  _Provider.unknown,
                  text.notRecorded,
                ),
                choiceItem(context, 'by-lab', _Provider.lab, text.lab),
                choiceItem(
                  context,
                  'by-self',
                  _Provider.self,
                  text.selfDeveloped,
                ),
              ],
              onChanged: (provider) => setState(() => _provider = provider!),
            ),
          ),
          if (_provider == _Provider.lab)
            LabSelect(
              key: const Key('developmentLabId'),
              rolls: widget.rolls,
              value: _labId,
              // A lab the roll already names can be saved without the list.
              currentId: _shown.developmentLabId,
              currentName: _shown.developmentLabName,
              errorText: errorFor('developmentLabId'),
              onChanged: (id) => setState(() => _labId = id),
            ),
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
          Labeled(
            label: text.developmentProcess,
            child: AppSelect<String?>(
              key: const Key('process'),
              initialValue: _process,
              decoration: InputDecoration(errorText: errorFor('process')),
              items: [
                choiceItem(context, 'process-none', null, text.notRecorded),
                for (final process in filmProcesses)
                  choiceItem(
                    context,
                    'process-$process',
                    process,
                    text.processName(selectKey(process)),
                  ),
              ],
              onChanged: (process) => setState(() => _process = process),
            ),
          ),
          if (_provider == _Provider.lab && lab != null)
            _services(context, text, lab),
          Labeled(
            label: text.pushPull,
            child: AppSelect<int>(
              key: const Key('pushPull'),
              initialValue: _pushPull,
              decoration: InputDecoration(
                // For reference: it never sets the adjustment.
                helperText: switch (_shown.shootingIso) {
                  final iso? => '${text.shootingIso}: $iso',
                  null => text.shootingIsoNotRecorded,
                },
                errorText: errorFor('pushPull'),
              ),
              items: [
                for (var stops = -3; stops <= 3; stops++)
                  choiceItem(context, 'stops-$stops', stops, '$stops'),
              ],
              onChanged: (stops) => setState(() => _pushPull = stops!),
            ),
          ),
          // The lab attaches it to the returned negative.
          if ((_marking || _shown.negativeCode != null) &&
              (!self || _negativeCode.text.isNotEmpty))
            Labeled(
              label: text.negativeCode,
              child: TextFormField(
                key: const Key('negativeCode'),
                controller: _negativeCode,
                maxLength: 200,
                decoration: InputDecoration(
                  hintText: text.negativeCodePlaceholder,
                  errorText: errorFor('negativeCode'),
                ),
              ),
            ),
          NotesField(
            key: const Key('processingNotes'),
            controller: _notes,
            label: text.processingNotes,
            placeholder: text.processingNotesPlaceholder,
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
              // The server's rules, which a change kept on this phone cannot
              // apply yet.
              rule: () => _developedRule(text),
              onChanged: (day) => setState(() => _developedDate = day),
            ),
          if (_marking || _shown.processingCost != null)
            MoneyFields(
              name: 'processingCost',
              label: text.processingCost,
              placeholder: text.pricePlaceholder,
              bothMessage: text.costBoth,
              amountKey: const Key('costAmount'),
              currencyKey: const Key('costCurrency'),
              amount: _amount,
              currency: _currency,
              errorFor: errorFor,
            ),
        ];
      },
    );
  }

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
}
