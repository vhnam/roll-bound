import 'package:material_ui/material_ui.dart';

import 'package:rollbound/domain/models/lab.dart';
import 'package:rollbound/domain/models/new_id.dart';
import 'package:rollbound/domain/models/roll_action.dart';
import 'package:rollbound/ui/core/design/app_select.dart';
import 'package:rollbound/ui/core/design/date_field.dart';
import 'package:rollbound/ui/core/design/labeled.dart';
import 'package:rollbound/ui/core/design/notice.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';
import 'package:rollbound/ui/features/film_rolls/view_models/rolls_view_model.dart';
import 'package:rollbound/ui/features/film_rolls/views/action_form.dart';
import 'package:rollbound/ui/features/film_rolls/views/form_fields.dart';

/// The contract's `SCAN_METHODS`.
const _methods = ['scanner', 'camera', 'other', 'unknown'];

enum _Provider { unknown, lab, self }

/// Add scan: who digitized the negatives, with what, and when.
class ScanScreen extends StatefulWidget {
  const ScanScreen({super.key, required this.rolls, required this.rollId});

  final RollsViewModel rolls;
  final String rollId;

  @override
  State<ScanScreen> createState() => _ScanScreenState();
}

class _ScanScreenState extends State<ScanScreen> {
  final _scanId = newId();
  String _method = 'unknown';
  _Provider _provider = _Provider.unknown;
  String? _labId, _scannerId, _scanDate;
  final _notes = TextEditingController();
  final _amount = TextEditingController();
  final _currency = TextEditingController();

  @override
  void initState() {
    super.initState();
    widget.rolls
      ..loadLabs()
      ..loadScanners();
  }

  @override
  void dispose() {
    _notes.dispose();
    _amount.dispose();
    _currency.dispose();
    super.dispose();
  }

  Lab? get _lab => _provider == _Provider.lab
      ? widget.rolls.labs?.where((lab) => lab.id == _labId).firstOrNull
      : null;

  ScanInput _input() => ScanInput(
    scanId: _scanId,
    method: _method,
    labId: _provider == _Provider.lab ? _labId : null,
    selfScanned: _provider == _Provider.self,
    // Kept in the form, and sent only for the method that has a scanner.
    scannerId: _method == 'scanner' ? _scannerId : null,
    scanDate: _scanDate,
    cost: MoneyFields.read(_amount, _currency),
    notes: trimmedOrNull(_notes),
  );

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    return ActionForm(
      rolls: widget.rolls,
      rollId: widget.rollId,
      action: RollAction.addScan,
      title: text.addScan,
      saveLabel: text.saveScan,
      savedMessage: text.scanAdded,
      input: _input,
      choicesReadAt: () => [
        widget.rolls.labsSavedAt,
        widget.rolls.scannersSavedAt,
      ],
      fields: (context, errorFor) => [
        if (widget.rolls.roll(widget.rollId)!.status == 'sentToLab')
          Notice(child: Text(text.scanKeepsStatus)),
        Labeled(
          label: text.method,
          child: AppSelect<String>(
            key: const Key('method'),
            initialValue: _method,
            decoration: InputDecoration(errorText: errorFor('method')),
            items: [
              for (final method in _methods)
                choiceItem(
                  context,
                  'method-$method',
                  method,
                  text.scanMethod(method),
                ),
            ],
            onChanged: (method) => setState(() => _method = method!),
          ),
        ),
        Labeled(
          label: text.scannedBy,
          child: AppSelect<_Provider>(
            key: const Key('scannedBy'),
            initialValue: _provider,
            decoration: InputDecoration(errorText: errorFor('selfScanned')),
            items: [
              choiceItem(
                context,
                'by-unknown',
                _Provider.unknown,
                text.notRecorded,
              ),
              choiceItem(context, 'by-lab', _Provider.lab, text.lab),
              choiceItem(context, 'by-self', _Provider.self, text.selfScanned),
            ],
            onChanged: (provider) => setState(() => _provider = provider!),
          ),
        ),
        if (_provider == _Provider.lab)
          LabSelect(
            key: const Key('labId'),
            rolls: widget.rolls,
            value: _labId,
            errorText: errorFor('labId'),
            onChanged: (id) => setState(() => _labId = id),
          ),
        if (_method == 'scanner')
          _scanners(context, text, errorFor('scannerId'))
        else if (_scannerId != null)
          Text(text.scannerNotSaved, key: const Key('scanner-not-saved')),
        DateField(
          key: const Key('scanDate'),
          label: text.date,
          value: _scanDate,
          today: widget.rolls.today,
          errorText: errorFor('scanDate'),
          rule: () {
            final developed = widget.rolls.roll(widget.rollId)!.developedDate;
            return developed != null &&
                    (_scanDate?.compareTo(developed) ?? 0) < 0
                ? text.scannedBeforeDeveloped
                : null;
          },
          onChanged: (day) => setState(() => _scanDate = day),
        ),
        MoneyFields(
          name: 'cost',
          label: text.cost,
          placeholder: text.pricePlaceholder,
          bothMessage: text.costBoth,
          amountKey: const Key('costAmount'),
          currencyKey: const Key('costCurrency'),
          amount: _amount,
          currency: _currency,
          errorFor: errorFor,
        ),
        NotesField(
          key: const Key('scanNotes'),
          controller: _notes,
          label: text.notes,
          placeholder: text.scanNotesPlaceholder,
          errorText: errorFor('notes'),
        ),
      ],
    );
  }

  /// The lab's own models first; none is chosen for the photographer.
  Widget _scanners(
    BuildContext context,
    AppLocalizations text,
    String? errorText,
  ) {
    final scanners = widget.rolls.scanners;
    if (scanners == null) {
      // The scanner is optional: the scan can be saved without the list.
      return ChoicesUnread(
        fetching: widget.rolls.fetchingScanners,
        message: text.scannersFailed,
        onRetry: widget.rolls.loadScanners,
      );
    }
    final lab = _lab;
    bool atLab(String id) => lab?.scannerIds.contains(id) == true;
    final choices = [
      for (final scanner in scanners)
        if (!scanner.archived) scanner,
    ];
    final ordered = [
      ...choices.where((scanner) => atLab(scanner.id)),
      ...choices.where((scanner) => !atLab(scanner.id)),
    ];
    return Labeled(
      label: text.scannerModel,
      child: AppSelect<String?>(
        key: const Key('scannerId'),
        initialValue: _scannerId,
        isDense: false,
        itemHeight: null,
        decoration: InputDecoration(
          hintText: text.scannerPlaceholder,
          errorText: errorText,
        ),
        items: [
          choiceItem<String?>(context, 'scanner-none', null, text.notRecorded),
          for (final scanner in ordered)
            choiceItem<String?>(
              context,
              'scanner-${scanner.id}',
              scanner.id,
              scanner.name,
              !atLab(scanner.id)
                  ? null
                  : scanner.id == lab!.defaultScannerId
                  ? text.defaultAtLab
                  : text.atThisLab,
            ),
        ],
        onChanged: (id) => setState(() => _scannerId = id),
      ),
    );
  }
}
