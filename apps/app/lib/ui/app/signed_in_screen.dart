import 'package:material_ui/material_ui.dart';

import 'package:rollbound/ui/core/design/shell.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';
import 'package:rollbound/ui/features/film_rolls/view_models/rolls_view_model.dart';
import 'package:rollbound/ui/features/film_rolls/views/home_screen.dart';
import 'package:rollbound/ui/features/film_rolls/views/rolls_screen.dart';
import 'package:rollbound/ui/features/film_stocks/view_models/stocks_view_model.dart';
import 'package:rollbound/ui/features/film_stocks/views/stocks_screen.dart';
import 'package:rollbound/ui/features/gear/view_models/gear_view_model.dart';
import 'package:rollbound/ui/features/gear/views/gear_screen.dart';

/// Home and Film rolls, over one read of the rolls, Stocks and Gear behind the
/// bottom bar.
class SignedInScreen extends StatefulWidget {
  const SignedInScreen({
    super.key,
    required this.createViewModel,
    required this.createStocksViewModel,
    required this.createGearViewModel,
    required this.account,
  });

  final RollsViewModel Function() createViewModel;
  final StocksViewModel Function() createStocksViewModel;
  final GearViewModel Function() createGearViewModel;
  final WidgetBuilder account;

  @override
  State<SignedInScreen> createState() => _SignedInScreenState();
}

class _SignedInScreenState extends State<SignedInScreen> {
  late final _rolls = widget.createViewModel();
  late final _stocks = widget.createStocksViewModel();
  late final _gear = widget.createGearViewModel();
  final _search = TextEditingController();
  int _screen = 0;

  @override
  void initState() {
    super.initState();
    _search.addListener(() => _rolls.search = _search.text);
    _rolls.load();
  }

  @override
  void dispose() {
    _rolls.dispose();
    _stocks.dispose();
    _gear.dispose();
    _search.dispose();
    super.dispose();
  }

  /// The tab, without the search that was left on it.
  void _openStatus(BuildContext context, String status) {
    _search.clear();
    DefaultTabController.of(context).index = rollTabs.indexOf(status);
    setState(() => _screen = 1);
  }

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    final accountButton = IconButton(
      key: const Key('account'),
      tooltip: text.account,
      icon: const Icon(Icons.account_circle_outlined),
      onPressed: () =>
          Navigator.of(context)
              .push(MaterialPageRoute<void>(builder: widget.account)),
    );
    return DefaultTabController(
      length: rollTabs.length,
      child: Scaffold(
        body: IndexedStack(
          index: _screen,
          children: [
            Builder(
              builder: (context) => HomeScreen(
                rolls: _rolls,
                accountButton: accountButton,
                onOpenStatus: (status) => _openStatus(context, status),
              ),
            ),
            RollsScreen(
              rolls: _rolls,
              search: _search,
              accountButton: accountButton,
            ),
            StocksScreen(stocks: _stocks, accountButton: accountButton),
            GearScreen(gear: _gear, accountButton: accountButton),
          ],
        ),
        bottomNavigationBar: LineNavigationBar(
          selectedIndex: _screen,
          onDestinationSelected: (index) {
            // Read when first opened, and again after a read that failed.
            if (index == 2 && !_stocks.read && !_stocks.fetching) {
              _stocks.load();
            }
            if (index == 3 && !_gear.read && !_gear.fetching) _gear.load();
            setState(() => _screen = index);
          },
          destinations: [
            NavigationDestination(
              key: const Key('nav-home'),
              icon: const Icon(Icons.home_outlined),
              selectedIcon: const Icon(Icons.home),
              label: text.home,
            ),
            NavigationDestination(
              key: const Key('nav-rolls'),
              icon: const Icon(Icons.camera_roll_outlined),
              selectedIcon: const Icon(Icons.camera_roll),
              label: text.rolls,
            ),
            NavigationDestination(
              key: const Key('nav-stocks'),
              icon: const Icon(Icons.local_movies_outlined),
              selectedIcon: const Icon(Icons.local_movies),
              label: text.stocks,
            ),
            NavigationDestination(
              key: const Key('nav-gear'),
              icon: const Icon(Icons.photo_camera_outlined),
              selectedIcon: const Icon(Icons.photo_camera),
              label: text.gear,
            ),
          ],
        ),
      ),
    );
  }
}
