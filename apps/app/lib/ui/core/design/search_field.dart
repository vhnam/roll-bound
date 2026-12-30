import 'package:material_ui/material_ui.dart';

import 'package:rollbound/ui/core/design/labeled.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';

/// The search box over a list, with a button that empties it.
class SearchField extends StatelessWidget {
  const SearchField({super.key, required this.controller, required this.hint});

  final TextEditingController controller;
  final String hint;

  @override
  Widget build(BuildContext context) => FieldText(
    child: ValueListenableBuilder(
      valueListenable: controller,
      builder: (context, value, _) => TextField(
        controller: controller,
        textInputAction: TextInputAction.search,
        autocorrect: false,
        decoration: InputDecoration(
          hintText: hint,
          prefixIcon: const Icon(Icons.search),
          suffixIcon: value.text.isEmpty
              ? null
              : IconButton(
                  tooltip: AppLocalizations.of(context).clearSearch,
                  icon: const Icon(Icons.close),
                  onPressed: controller.clear,
                ),
        ),
      ),
    ),
  );
}
