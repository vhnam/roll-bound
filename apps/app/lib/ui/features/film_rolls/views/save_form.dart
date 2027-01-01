import 'package:material_ui/material_ui.dart';

import 'package:rollbound/ui/core/design/notice.dart';
import 'package:rollbound/ui/core/design/shell.dart';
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

  /// Read only after the fields are found valid: how to send the entries.
  final Future<ActionFailure?> Function() Function() request;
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
  bool _asking = false;
  ActionFailure? _failure;

  Future<void> _save() async {
    if (!_form.currentState!.validate()) return;
    final send = widget.request();
    setState(() {
      _saving = true;
      _failure = null;
    });
    final failure = await send();
    // The session may have ended, which closes this screen.
    if (!mounted) return;
    if (failure == null) return _saved();
    // Shown under the leave prompt, which would hide it.
    if (_asking) {
      final route = ModalRoute.of(context)!;
      Navigator.of(context).popUntil((top) => top == route);
    }
    setState(() {
      _saving = false;
      _failure = failure;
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
    _asking = true;
    final leave = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(text.leaveTitle),
        content: Text(text.leaveSaved),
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
    _asking = false;
    if (leave == true && mounted) {
      widget.rolls.stopWaiting();
      Navigator.of(context).pop();
    }
  }

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    return ListenableBuilder(
      listenable: widget.rolls,
      builder: (context, _) {
        final unavailable = widget.unavailable?.call();
        final scaffold = Scaffold(
          appBar: AppBar(title: Text(widget.title)),
          body: PageBody(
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
                                  ActionProblem.unconfirmed ||
                                  ActionProblem.badAnswer =>
                                    text.changeNotConfirmed,
                                  ActionProblem.cameraInUse => text.cameraInUse,
                                  ActionProblem.notAllowed =>
                                    text.actionNotAllowed,
                                  ActionProblem.invalid => text.checkFields,
                                  ActionProblem.forbidden =>
                                    text.actionForbidden,
                                  ActionProblem.alreadyAdded =>
                                    text.alreadyAdded,
                                  ActionProblem.refused ||
                                  ActionProblem.earlierPending =>
                                    text.actionRefused,
                                  ActionProblem.notSaved =>
                                    text.notSavedOnPhone,
                                }, key: Key('failure-${failure.problem.name}')),
                              ),
                            ),
                          FilledButton(
                            key: const Key('save'),
                            onPressed:
                                _saving || widget.canSave?.call() == false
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
          canPop: unavailable != null || !_saving,
          onPopInvokedWithResult: (didPop, _) {
            if (!didPop) _confirmLeave();
          },
          child: scaffold,
        );
      },
    );
  }
}
