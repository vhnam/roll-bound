import 'package:material_ui/material_ui.dart';

import 'package:rollbound/domain/models/camera.dart';
import 'package:rollbound/domain/models/new_id.dart';
import 'package:rollbound/domain/models/roll_action.dart';
import 'package:rollbound/ui/core/format.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';
import 'package:rollbound/ui/features/film_rolls/view_models/rolls_view_model.dart';
import 'package:rollbound/ui/features/film_rolls/views/action_form.dart';
import 'package:rollbound/ui/features/film_rolls/views/roll_widgets.dart';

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
      input: () => LoadInput(
        sessionId: _sessionId,
        cameraId: _cameraId!,
        loadedDate: _loadedDate,
        shootingIso: int.tryParse(_iso.text.trim()),
      ),
      fields: (context, refused) => [
        _cameras(context, text, refused.contains('cameraId')),
        DateField(
          key: const Key('loadedDate'),
          label: text.loadedDate,
          value: _loadedDate,
          today: widget.rolls.today,
          errorText: refused.contains('loadedDate') ? text.invalidValue : null,
          onChanged: (day) => setState(() => _loadedDate = day),
        ),
        NumberField(
          key: const Key('shootingIso'),
          controller: _iso,
          label: text.shootingIso,
          min: 1,
          max: 25600,
          errorText: refused.contains('shootingIso') ? text.invalidValue : null,
        ),
      ],
    );
  }

  Widget _cameras(BuildContext context, AppLocalizations text, bool refused) {
    final cameras = widget.rolls.cameras;
    if (cameras == null) {
      return widget.rolls.fetchingCameras
          ? const Center(child: CircularProgressIndicator())
          : Column(
              children: [
                Text(text.camerasFailed),
                TextButton(
                  key: const Key('retry'),
                  onPressed: widget.rolls.load,
                  child: Text(text.retry),
                ),
              ],
            );
    }
    final choices = cameraChoices(
      cameras,
      widget.rolls.all!,
      widget.rolls.roll(widget.rollId)!.format,
    );
    // A camera that has since been taken is no longer chosen.
    Camera? chosen() => choices
        .where((choice) => choice.isUsable && choice.camera.id == _cameraId)
        .firstOrNull
        ?.camera;
    final theme = Theme.of(context);
    final error = TextStyle(color: theme.colorScheme.error);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        FormField<String>(
          forceErrorText: refused ? text.invalidValue : null,
          validator: (_) => chosen() == null ? text.chooseCamera : null,
          builder: (field) => Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Semantics(
                header: true,
                child: Text(text.camera, style: theme.textTheme.titleSmall),
              ),
              if (choices.isEmpty) Text(text.noCompatibleCamera),
              RadioGroup<String>(
                groupValue: chosen()?.id,
                onChanged: (id) {
                  setState(() {
                    _cameraId = id;
                    _backConfirmed = false;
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
              if (field.errorText case final message?)
                Text(message, style: error),
            ],
          ),
        ),
        if (chosen()?.needsBackConfirmation == true)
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
                  title: Text(
                    text.backConfirmed(
                      formatLabel(
                        text,
                        widget.rolls.roll(widget.rollId)!.format,
                      ),
                    ),
                  ),
                  onChanged: (checked) {
                    setState(() => _backConfirmed = checked!);
                    field.didChange(checked);
                  },
                ),
                if (field.errorText case final message?)
                  Text(message, style: error),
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
        // Trimmed as the server stores it, so a retry can recognize it.
        shootingNotes: _notes.text.trim().isEmpty ? null : _notes.text.trim(),
      ),
      fields: (context, refused) => [
        DateField(
          key: const Key('unloadedDate'),
          label: text.unloadedDate,
          value: _unloadedDate,
          today: widget.rolls.today,
          errorText: refused.contains('unloadedDate')
              ? text.invalidValue
              : null,
          onChanged: (day) => setState(() => _unloadedDate = day),
        ),
        NumberField(
          key: const Key('exposedFrames'),
          controller: _frames,
          label: text.exposedFrames,
          min: 0,
          max: 999,
          errorText: refused.contains('exposedFrames')
              ? text.invalidValue
              : null,
        ),
        TextFormField(
          key: const Key('shootingNotes'),
          controller: _notes,
          maxLength: 1000,
          minLines: 3,
          maxLines: null,
          textCapitalization: TextCapitalization.sentences,
          decoration: InputDecoration(labelText: text.shootingNotes),
          forceErrorText: refused.contains('shootingNotes')
              ? text.invalidValue
              : null,
        ),
      ],
    );
  }
}
