import 'package:material_ui/material_ui.dart';

import 'package:rollbound/ui/core/design/date_field.dart';
import 'package:rollbound/domain/models/camera.dart';
import 'package:rollbound/domain/models/lens.dart';
import 'package:rollbound/domain/models/new_id.dart';
import 'package:rollbound/domain/models/roll_action.dart';
import 'package:rollbound/ui/core/format.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';
import 'package:rollbound/ui/features/film_rolls/view_models/rolls_view_model.dart';
import 'package:rollbound/ui/features/film_rolls/views/action_form.dart';
import 'package:rollbound/ui/features/film_rolls/views/form_fields.dart';
import 'package:rollbound/ui/features/film_rolls/views/development_screen.dart';
import 'package:rollbound/ui/features/film_rolls/views/scan_screen.dart';

void openAction(
  BuildContext context,
  RollsViewModel rolls,
  String rollId,
  RollAction action,
) => Navigator.of(context).push(
  MaterialPageRoute<void>(
    builder: (_) => switch (action) {
      RollAction.load => _LoadScreen(rolls: rolls, rollId: rollId),
      RollAction.unload => _UnloadScreen(rolls: rolls, rollId: rollId),
      RollAction.sendToLab || RollAction.markDeveloped => DevelopmentScreen(
        rolls: rolls,
        rollId: rollId,
        action: action,
      ),
      RollAction.addScan => ScanScreen(rolls: rolls, rollId: rollId),
      RollAction.discard => _DiscardScreen(rolls: rolls, rollId: rollId),
      RollAction.returnToStock => _ReturnToStockScreen(
        rolls: rolls,
        rollId: rollId,
      ),
    },
  ),
);

class _LoadScreen extends StatefulWidget {
  const _LoadScreen({required this.rolls, required this.rollId});

  final RollsViewModel rolls;
  final String rollId;

  @override
  State<_LoadScreen> createState() => _LoadScreenState();
}

class _LoadScreenState extends State<_LoadScreen> {
  final _sessionId = newId();
  late final _iso = TextEditingController(
    text: widget.rolls.roll(widget.rollId)?.shootingIso?.toString(),
  );
  late String? _loadedDate = isoDate(widget.rolls.today);
  String? _cameraId;
  bool _backConfirmed = false;
  final _lensIds = <String>{};
  bool _otherMounts = false;

  @override
  void initState() {
    super.initState();
    widget.rolls.loadLenses();
  }

  @override
  void dispose() {
    _iso.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    return ActionForm(
      rolls: widget.rolls,
      rollId: widget.rollId,
      action: RollAction.load,
      title: text.loadRoll,
      saveLabel: text.saveLoading,
      savedMessage: text.rollLoaded,
      choicesReadAt: () => [widget.rolls.lensesSavedAt],
      choicesAvailable: () => widget.rolls.cameras != null,
      input: () => LoadInput(
        sessionId: _sessionId,
        cameraId: _cameraId!,
        loadedDate: _loadedDate,
        shootingIso: int.tryParse(_iso.text.trim()),
        lensIds: _sentLensIds(),
      ),
      fields: (context, errorFor) => [
        _cameras(context, text, errorFor('cameraId')),
        if (_camera() case final camera? when camera.interchangeable)
          _lenses(context, text, camera, errorFor('lensIds')),
        DateField(
          key: const Key('loadedDate'),
          label: text.loadedDate,
          value: _loadedDate,
          today: widget.rolls.today,
          errorText: errorFor('loadedDate'),
          onChanged: (day) => setState(() => _loadedDate = day),
        ),
        NumberField(
          key: const Key('shootingIso'),
          controller: _iso,
          label: text.shootingIso,
          placeholder: text.isoPlaceholder,
          min: 1,
          max: 25600,
          errorText: errorFor('shootingIso'),
        ),
      ],
    );
  }

  List<CameraChoice> _cameraChoices() => cameraChoices(
    widget.rolls.cameras ?? const [],
    // While it is saved, this roll is not another one in the camera.
    [...widget.rolls.all!.where((roll) => roll.id != widget.rollId)],
    widget.rolls.roll(widget.rollId)!.format,
  );

  /// A camera that has since been taken is no longer chosen.
  Camera? _camera() => _cameraChoices()
      .where((choice) => choice.isUsable && choice.camera.id == _cameraId)
      .firstOrNull
      ?.camera;

  /// Without those that are no longer owned or listed, and none for a fixed
  /// lens.
  Set<String> _sentLensIds() => _camera()?.interchangeable == true
      ? {
          for (final lens in widget.rolls.lenses ?? const <Lens>[])
            if (lens.owned && _lensIds.contains(lens.id)) lens.id,
        }
      : const {};

  Widget _lenses(
    BuildContext context,
    AppLocalizations text,
    Camera camera,
    String? refused,
  ) {
    final theme = Theme.of(context);
    final lenses = widget.rolls.lenses;
    final owned = [...?lenses?.where((lens) => lens.owned)];
    final matches = owned.where((lens) => lens.fits(camera)).length;
    final full = _sentLensIds().length >= maxLoadedLenses;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Semantics(
          header: true,
          child: Text(text.lensesOptional, style: theme.textTheme.titleSmall),
        ),
        if (lenses == null)
          ChoicesUnread(
            fetching: widget.rolls.fetchingLenses,
            message: text.lensesFailed,
            onRetry: widget.rolls.loadLenses,
          )
        else ...[
          if (camera.mountId != null && matches == 0) Text(text.noLensForMount),
          for (final lens in lensChoices(
            lenses,
            camera,
            otherMounts: _otherMounts,
            chosen: _lensIds,
          ))
            CheckboxListTile(
              key: Key('lens-${lens.id}'),
              value: _lensIds.contains(lens.id),
              enabled: _lensIds.contains(lens.id) || !full,
              contentPadding: EdgeInsets.zero,
              controlAffinity: ListTileControlAffinity.leading,
              title: Text(lens.title),
              subtitle: lens.fits(camera) ? Text(text.sameMount) : null,
              onChanged: (checked) => setState(
                () =>
                    checked! ? _lensIds.add(lens.id) : _lensIds.remove(lens.id),
              ),
            ),
          if (matches > 0)
            Text(text.mountHelp, style: theme.textTheme.bodySmall),
          if (camera.mountId != null && owned.length > matches)
            SwitchListTile(
              key: const Key('other-mounts'),
              value: _otherMounts,
              contentPadding: EdgeInsets.zero,
              title: Text(text.showOtherMounts),
              onChanged: (show) => setState(() => _otherMounts = show),
            ),
        ],
        if (refused != null)
          Text(
            refused,
            key: const Key('lensIds-error'),
            style: TextStyle(color: theme.colorScheme.error),
          ),
      ],
    );
  }

  Widget _cameras(
    BuildContext context,
    AppLocalizations text,
    String? refused,
  ) {
    final cameras = widget.rolls.cameras;
    if (cameras == null) {
      return ChoicesUnread(
        fetching: widget.rolls.fetchingCameras,
        message: text.camerasFailed,
        onRetry: widget.rolls.loadCameras,
      );
    }
    final format = widget.rolls.roll(widget.rollId)!.format;
    final choices = _cameraChoices();
    final theme = Theme.of(context);
    Widget error(String message) =>
        Text(message, style: TextStyle(color: theme.colorScheme.error));
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        FormField<String>(
          validator: (_) => _camera() == null ? text.chooseCamera : null,
          builder: (field) => Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Semantics(
                header: true,
                child: Text(text.camera, style: theme.textTheme.titleSmall),
              ),
              if (choices.isEmpty) Text(text.noCompatibleCamera),
              RadioGroup<String>(
                groupValue: _camera()?.id,
                onChanged: (id) {
                  setState(() {
                    _cameraId = id;
                    _backConfirmed = false;
                    // Never keep a lens that the new list would not show.
                    _lensIds.clear();
                    _otherMounts = false;
                  });
                  field.didChange(id);
                },
                child: Column(
                  children: [
                    for (final choice in choices)
                      RadioListTile<String>(
                        key: Key('camera-${choice.camera.id}'),
                        value: choice.camera.id,
                        enabled: choice.isUsable,
                        contentPadding: EdgeInsets.zero,
                        title: Text(choice.camera.title),
                        subtitle: switch (choice) {
                          (camera: Camera(owned: false), loadedRoll: _) => Text(
                            text.previouslyOwned,
                            key: const Key('not-owned'),
                          ),
                          (camera: _, loadedRoll: final roll?) => Text(
                            text.cameraHasLoaded(
                              '${roll.stockBrand} ${roll.stockName}',
                            ),
                          ),
                          _ => null,
                        },
                      ),
                  ],
                ),
              ),
              if (field.errorText ?? refused case final message?)
                error(message),
            ],
          ),
        ),
        if (_camera()?.needsBackConfirmation == true)
          FormField<bool>(
            // A new camera asks again.
            key: ValueKey(_cameraId),
            validator: (_) => _backConfirmed ? null : text.confirmBack,
            builder: (field) => Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                CheckboxListTile(
                  key: const Key('back-confirmed'),
                  value: _backConfirmed,
                  contentPadding: EdgeInsets.zero,
                  controlAffinity: ListTileControlAffinity.leading,
                  title: Text(text.backConfirmed(formatLabel(text, format))),
                  onChanged: (checked) {
                    setState(() => _backConfirmed = checked!);
                    field.didChange(checked);
                  },
                ),
                if (field.errorText case final message?) error(message),
              ],
            ),
          ),
      ],
    );
  }
}

class _UnloadScreen extends StatefulWidget {
  const _UnloadScreen({required this.rolls, required this.rollId});

  final RollsViewModel rolls;
  final String rollId;

  @override
  State<_UnloadScreen> createState() => _UnloadScreenState();
}

class _UnloadScreenState extends State<_UnloadScreen> {
  final _frames = TextEditingController();
  final _notes = TextEditingController();
  String? _unloadedDate;

  @override
  void dispose() {
    _frames.dispose();
    _notes.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    return ActionForm(
      rolls: widget.rolls,
      rollId: widget.rollId,
      action: RollAction.unload,
      title: text.unloadRoll,
      saveLabel: text.saveUnloading,
      savedMessage: text.rollUnloaded,
      input: () => UnloadInput(
        unloadedDate: _unloadedDate,
        exposedFrames: int.tryParse(_frames.text.trim()),
        shootingNotes: trimmedOrNull(_notes),
      ),
      fields: (context, errorFor) => [
        DateField(
          key: const Key('unloadedDate'),
          label: text.unloadedDate,
          value: _unloadedDate,
          today: widget.rolls.today,
          errorText: errorFor('unloadedDate'),
          // The server's rule, which a load still on this phone cannot apply
          // yet.
          rule: () {
            final loaded = widget.rolls
                .roll(widget.rollId)
                ?.loading
                ?.loadedDate;
            return loaded != null && (_unloadedDate?.compareTo(loaded) ?? 0) < 0
                ? text.unloadedBeforeLoaded
                : null;
          },
          onChanged: (day) => setState(() => _unloadedDate = day),
        ),
        NumberField(
          key: const Key('exposedFrames'),
          controller: _frames,
          label: text.exposedFrames,
          placeholder: text.framesPlaceholder,
          min: 0,
          max: 999,
          errorText: errorFor('exposedFrames'),
        ),
        NotesField(
          key: const Key('shootingNotes'),
          controller: _notes,
          label: text.shootingNotes,
          placeholder: text.shootingNotesPlaceholder,
          errorText: errorFor('shootingNotes'),
        ),
      ],
    );
  }
}

/// The contract's limit of a roll's notes and of a discard reason.
const _notesLimit = 2000;

class _DiscardScreen extends StatefulWidget {
  const _DiscardScreen({required this.rolls, required this.rollId});

  final RollsViewModel rolls;
  final String rollId;

  @override
  State<_DiscardScreen> createState() => _DiscardScreenState();
}

class _DiscardScreenState extends State<_DiscardScreen> {
  final _reason = TextEditingController();

  @override
  void dispose() {
    _reason.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    return ActionForm(
      rolls: widget.rolls,
      rollId: widget.rollId,
      action: RollAction.discard,
      title: text.discardRoll,
      saveLabel: text.saveDiscard,
      savedMessage: text.rollDiscarded,
      input: () => DiscardInput(
        reason: _reason.text.trim(),
        roll: widget.rolls.roll(widget.rollId)!,
        today: isoDate(widget.rolls.today),
      ),
      fields: (context, errorFor) => [
        NotesField(
          key: const Key('reason'),
          controller: _reason,
          label: text.discardReason,
          placeholder: text.discardReasonPlaceholder,
          maxLength: _notesLimit,
          requiredMessage: text.enterReason,
          // The server appends it to the notes, which have a limit.
          rule: (reason) =>
              [
                    widget.rolls.roll(widget.rollId)?.notes,
                    reason,
                  ].nonNulls.join('\n\n').length >
                  _notesLimit
              ? text.reasonTooLong
              : null,
          // The entry is checked here, so the server refuses the reason only
          // when it does not fit after the roll's notes.
          errorText: errorFor('reason') == null ? null : text.reasonTooLong,
        ),
      ],
    );
  }
}

class _ReturnToStockScreen extends StatelessWidget {
  const _ReturnToStockScreen({required this.rolls, required this.rollId});

  final RollsViewModel rolls;
  final String rollId;

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    return ActionForm(
      rolls: rolls,
      rollId: rollId,
      action: RollAction.returnToStock,
      title: text.returnToStock,
      saveLabel: text.returnToStock,
      savedMessage: text.rollReturned,
      input: ReturnToStockInput.new,
      fields: (context, errorFor) => const [],
    );
  }
}
