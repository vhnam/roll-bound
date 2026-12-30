import 'package:material_ui/material_ui.dart';

import 'package:rollbound/ui/core/design/tokens.dart';

/// The web's `Select`: a menu that stands out from the page, with a check on the
/// chosen item.
class AppSelect<T> extends StatefulWidget {
  const AppSelect({
    super.key,
    required this.items,
    required this.onChanged,
    this.initialValue,
    this.decoration = const InputDecoration(),
    this.validator,
    this.isDense = true,
    this.itemHeight = controlHeight,
  });

  final List<DropdownMenuItem<T>> items;
  final ValueChanged<T?> onChanged;
  final T? initialValue;
  final InputDecoration decoration;
  final FormFieldValidator<T>? validator;

  /// False, with a null [itemHeight], for items of more than one line.
  final bool isDense;
  final double? itemHeight;

  @override
  State<AppSelect<T>> createState() => _AppSelectState<T>();
}

class _AppSelectState<T> extends State<AppSelect<T>> {
  late T? _value = widget.initialValue;

  @override
  void didUpdateWidget(AppSelect<T> old) {
    super.didUpdateWidget(old);
    if (old.initialValue != widget.initialValue) _value = widget.initialValue;
  }

  @override
  Widget build(BuildContext context) => DropdownButtonFormField<T>(
    initialValue: widget.initialValue,
    isExpanded: true,
    isDense: widget.isDense,
    itemHeight: widget.itemHeight,
    iconSize: iconSize,
    borderRadius: BorderRadius.zero,
    // The muted color: the page and the fields are the background color.
    dropdownColor: Theme.of(context).colorScheme.surfaceContainerHighest,
    decoration: widget.decoration,
    validator: widget.validator,
    // The closed field shows the item without its check.
    selectedItemBuilder: (context) => [
      for (final item in widget.items)
        Align(alignment: AlignmentDirectional.centerStart, child: item.child),
    ],
    items: [
      for (final item in widget.items)
        DropdownMenuItem<T>(
          key: item.key,
          value: item.value,
          child: Semantics(
            selected: item.value == _value,
            child: Row(
              spacing: Space.sm,
              children: [
                Expanded(child: item.child),
                if (item.value == _value)
                  const Icon(Icons.check, size: iconSize),
              ],
            ),
          ),
        ),
    ],
    onChanged: (value) {
      setState(() => _value = value);
      widget.onChanged(value);
    },
  );
}
