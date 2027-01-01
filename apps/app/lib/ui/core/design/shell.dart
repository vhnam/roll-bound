import 'package:material_ui/material_ui.dart';

import 'package:rollbound/ui/core/design/tokens.dart';

/// The logo and name over every top-level screen, and over Sign in.
class BrandAppBar extends StatelessWidget implements PreferredSizeWidget {
  const BrandAppBar({super.key, this.leading});

  final Widget? leading;

  @override
  Size get preferredSize => const Size.fromHeight(kToolbarHeight);

  @override
  Widget build(BuildContext context) => AppBar(
    leading: leading,
    // Material keeps 16 from the menu icon to the title, and the 56 wide
    // leading slot already holds them.
    titleSpacing: leading == null ? null : 0,
    title: Row(
      spacing: Space.md,
      children: [
        // The name beside it says what the logo is.
        Image.asset(
          'assets/logo.png',
          width: 32,
          height: 32,
          excludeFromSemantics: true,
        ),
        const Text('Rollbound'),
      ],
    ),
  );
}

/// The name of a top-level screen, at the top of its content.
class PageTitle extends StatelessWidget {
  const PageTitle(this.title, {super.key});

  final String title;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.fromLTRB(Space.lg, Space.lg, Space.lg, Space.sm),
    child: Semantics(
      header: true,
      child: Align(
        alignment: AlignmentDirectional.centerStart,
        child: Text(title, style: Theme.of(context).textTheme.headlineSmall),
      ),
    ),
  );
}

/// A screen's body, inside the safe area and capped at [contentWidth].
class PageBody extends StatelessWidget {
  const PageBody({super.key, required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) => SafeArea(
    child: Center(
      child: SizedBox(
        width: contentWidth,
        height: double.infinity,
        child: child,
      ),
    ),
  );
}

/// The bottom bar: a line over the chosen destination instead of a pill.
class LineNavigationBar extends StatelessWidget {
  const LineNavigationBar({
    super.key,
    required this.selectedIndex,
    required this.onDestinationSelected,
    required this.destinations,
  });

  final int selectedIndex;
  final ValueChanged<int> onDestinationSelected;
  final List<NavigationDestination> destinations;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final count = destinations.length;
    return DecoratedBox(
      decoration: BoxDecoration(
        border: Border(top: BorderSide(color: colors.outlineVariant)),
      ),
      child: Stack(
        children: [
          NavigationBar(
            selectedIndex: selectedIndex,
            onDestinationSelected: onDestinationSelected,
            destinations: destinations,
          ),
          Positioned.fill(
            bottom: null,
            child: AnimatedAlign(
              duration: MediaQuery.disableAnimationsOf(context)
                  ? Duration.zero
                  : const Duration(milliseconds: 200),
              curve: Curves.easeOut,
              // -1 is the first destination, 1 the last.
              alignment: AlignmentDirectional(
                count < 2 ? 0 : selectedIndex * 2 / (count - 1) - 1,
                0,
              ),
              child: FractionallySizedBox(
                widthFactor: 1 / count,
                child: ColoredBox(
                  color: colors.primary,
                  child: const SizedBox(height: 2),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
