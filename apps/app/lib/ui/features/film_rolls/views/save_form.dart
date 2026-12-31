import 'package:material_ui/material_ui.dart';

import 'package:rollbound/ui/core/design/notice.dart';
import 'package:rollbound/ui/core/design/tokens.dart';
import 'package:rollbound/domain/models/roll_action.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';
import 'package:rollbound/ui/core/saved_copy_time.dart';
import 'package:rollbound/ui/features/film_rolls/view_models/rolls_view_model.dart';

/// A screen that saves to the server: the fields and Save. It stays open, with
/// the entries, until the save is known to have succeeded.
class SaveForm extends StatefulWidget {
  const SaveForm({
    super.key,
    required this.rolls,
    required this.title,
    required this.saveLabel,
    required this.request,
    required this.onSaved,
    required this.fields,
    this.unavailable,
    this.canSave,
    this.savedAt,
  });

  final RollsViewModel rolls;
  final String title, saveLabel;

  /// Read only after the fields are found valid: how to send the entries, and
  /// how to check, sending nothing, whether they were recorded.
  final ({
    Future<ActionFailure?> Function() send,
    Future<ActionFailure?> Function() check,
  })
  Function()
  request;
  final void Function(BuildContext context) onSaved;

  /// [errorFor] is the message for a request field that the server refused. It
  /// is only shown: it must not keep Save from sending the field again.
  final List<Widget> Function(
    BuildContext context,
    String? Function(String field) errorFor,
  )
  fields;

  /// Said in place of the whole form, when there is nothing left to save to.
  final String? Function()? unavailable;
  final bool Function()? canSave;

  /// When what the form shows was read, while it is the phone's copy.
  final DateTime? Function()? savedAt;

  @override
  State<SaveForm> createState() => _SaveFormState();
}

class _SaveFormState extends State<SaveForm> {
  final _form = GlobalKey<FormState>();
  bool _saving = false;
  ActionFailure? _failure;

  /// Checks what Save last sent, while its result is unknown.
  Future<ActionFailure?> Function()? _check;

  /// A save whose result was never learned can still take effect.
  bool _unconfirmed = false;

  Future<void> _save() async {
    if (!_form.currentState!.validate()) return;
    final request = widget.request();
    _check = request.check;
    await _run(request.send);
  }

  Future<void> _run(Future<ActionFailure?> Function() request) async {
    setState(() {
      _saving = true;
      _failure = null;
    });
    final failure = await request();
    // The session may have ended, which closes this screen.
    if (!mounted) return;
    if (failure == null) return _saved();
    setState(() {
      _saving = false;
      _failure = failure;
      _unconfirmed = switch (failure.problem) {
        ActionProblem.unconfirmed || ActionProblem.unchanged => true,
        // The version or the IDs are used up: nothing earlier can apply.
        ActionProblem.changed || ActionProblem.alreadyAdded => false,
        _ => _unconfirmed,
      };
    });
  }

  void _saved() {
    final route = ModalRoute.of(context)!;
    // Left while the save was in flight: there is nothing to close.
    if (!route.isActive) return;
    // The leave prompt or a picker may be open over the form.
    Navigator.of(context).popUntil((top) => top == route);
    widget.onSaved(context);
  }

  Future<void> _confirmLeave() async {
    final text = AppLocalizations.of(context);
    final leave = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(text.leaveTitle),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: Space.sm,
          children: [Text(text.leaveLost), Text(text.leaveUnconfirmed)],
        ),
        actions: [
          TextButton(
            key: const Key('stay'),
            onPressed: () => Navigator.of(context).pop(false),
            child: Text(text.stay),
          ),
          TextButton(
            key: const Key('leave'),
            onPressed: () => Navigator.of(context).pop(true),
            child: Text(text.leave),
          ),
        ],
      ),
    );
    if (leave == true && mounted) Navigator.of(context).pop();
  }

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    return ListenableBuilder(
      listenable: widget.rolls,
      builder: (context, _) {
        final unavailable = widget.unavailable?.call();
        final blocked = switch (_failure?.problem) {
          ActionProblem.unconfirmed || ActionProblem.alreadyAdded => true,
          _ => false,
        };
        final scaffold = Scaffold(
          appBar: AppBar(title: Text(widget.title)),
          body: SafeArea(
            // Not a lazy list: a field scrolled away must still be validated.
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(Space.lg),
              child: unavailable != null
                  ? Text(unavailable, key: const Key('form-unavailable'))
                  : Form(
                      key: _form,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        spacing: Space.lg,
                        children: [
                          if (widget.savedAt?.call() case final readAt?)
                            SavedCopyTime(readAt),
                          ...widget.fields(
                            context,
                            (field) => _failure?.fields.contains(field) == true
                                ? text.invalidValue
                                : null,
                          ),
                          if (_failure case final failure?)
                            Semantics(
                              liveRegion: true,
                              child: Notice(
                                error: true,
                                child: Text(switch (failure.problem) {
                                  ActionProblem.changed => text.rollChanged,
                                  ActionProblem.unconfirmed =>
                                    text.saveUncertain,
                                  ActionProblem.unchanged => text.saveFailed,
                                  ActionProblem.cameraInUse => text.cameraInUse,
                                  ActionProblem.notAllowed =>
                                    text.actionNotAllowed,
                                  ActionProblem.invalid => text.checkFields,
                                  ActionProblem.forbidden =>
                                    text.actionForbidden,
                                  ActionProblem.alreadyAdded =>
                                    text.alreadyAdded,
                                  ActionProblem.refused => text.actionRefused,
                                  ActionProblem.notSaved =>
                                    text.notSavedOnPhone,
                                  ActionProblem.earlierPending =>
                                    text.earlierPending,
                                  ActionProblem.needsAttention =>
                                    text.resolveFirst,
                                }, key: Key('failure-${failure.problem.name}')),
                              ),
                            ),
                          if (_failure?.problem == ActionProblem.unconfirmed)
                            OutlinedButton(
                              key: const Key('check'),
                              onPressed: () => _run(_check!),
                              child: Text(text.checkSave),
                            ),
                          FilledButton(
                            key: const Key('save'),
                            onPressed:
                                _saving ||
                                    blocked ||
                                    widget.canSave?.call() == false
                                ? null
                                : _save,
                            child: _saving
                                ? const SizedBox.square(
                                    dimension: 20,
                                    child: CircularProgressIndicator(
                                      strokeWidth: 2,
                                    ),
                                  )
                                : Text(widget.saveLabel),
                          ),
                        ],
                      ),
                    ),
            ),
          ),
        );
        return PopScope(
          canPop: unavailable != null || !(_saving || _unconfirmed),
          onPopInvokedWithResult: (didPop, _) {
            if (!didPop) _confirmLeave();
          },
          child: scaffold,
        );
      },
    );
  }
}
