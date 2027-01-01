import 'package:material_ui/material_ui.dart';

import 'package:rollbound/ui/core/design/empty_state.dart';
import 'package:rollbound/ui/core/design/shell.dart';
import 'package:rollbound/ui/core/design/tokens.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';

/// Asks before the unsent changes of another account are discarded.
class OtherAccountScreen extends StatefulWidget {
  const OtherAccountScreen({
    super.key,
    required this.unsent,
    required this.onDiscard,
    required this.onKeep,
  });

  final int unsent;

  /// False when they cannot be removed.
  final Future<bool> Function() onDiscard;

  /// Signs out.
  final Future<void> Function() onKeep;

  @override
  State<OtherAccountScreen> createState() => _OtherAccountScreenState();
}

class _OtherAccountScreenState extends State<OtherAccountScreen> {
  bool _busy = false;
  bool _failed = false;

  Future<void> _discard() async {
    setState(() {
      _busy = true;
      _failed = false;
    });
    final done = await widget.onDiscard();
    // Done, this screen is already replaced.
    if (!mounted) return;
    setState(() {
      _busy = false;
      _failed = !done;
    });
  }

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    return Scaffold(
      body: PageBody(
        child: Center(
          child: SingleChildScrollView(
            child: EmptyState(
              icon: Icons.lock_outline,
              title: text.otherAccountTitle,
              description: text.otherAccountUnsent(widget.unsent),
              action: Column(
                children: [
                  if (_failed)
                    Semantics(
                      liveRegion: true,
                      child: Text(
                        text.somethingWrong,
                        key: const Key('discard-failed'),
                        style: TextStyle(
                          color: Theme.of(context).colorScheme.error,
                        ),
                      ),
                    ),
                  const SizedBox(height: Space.md),
                  FilledButton(
                    key: const Key('keep-others'),
                    onPressed: _busy ? null : widget.onKeep,
                    child: Text(text.keepOthers),
                  ),
                  const SizedBox(height: Space.md),
                  OutlinedButton(
                    key: const Key('discard-others'),
                    onPressed: _busy ? null : _discard,
                    child: Text(text.discardOthers),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
