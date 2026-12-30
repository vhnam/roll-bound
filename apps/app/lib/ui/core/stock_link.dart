import 'package:material_ui/material_ui.dart';

/// Opens a film stock's details from a screen of another feature, which may not
/// import it. The root wiring provides it, above the navigator.
class StockLink extends InheritedWidget {
  const StockLink({super.key, required this.open, required super.child});

  final void Function(BuildContext context, String stockId) open;

  static StockLink of(BuildContext context) =>
      context.getInheritedWidgetOfExactType<StockLink>()!;

  @override
  bool updateShouldNotify(StockLink oldWidget) => false;
}
