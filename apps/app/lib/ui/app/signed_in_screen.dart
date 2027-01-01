import 'package:material_ui/material_ui.dart';

import 'package:rollbound/domain/models/session.dart';
import 'package:rollbound/ui/app/app_drawer.dart';
import 'package:rollbound/ui/core/design/shell.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';
import 'package:rollbound/ui/features/film_rolls/view_models/rolls_view_model.dart';
import 'package:rollbound/ui/features/film_rolls/views/home_screen.dart';
import 'package:rollbound/ui/features/film_rolls/views/rolls_screen.dart';
import 'package:rollbound/ui/features/film_stocks/view_models/stocks_view_model.dart';
import 'package:rollbound/ui/features/film_stocks/views/stocks_screen.dart';
import 'package:rollbound/ui/features/gear/view_models/gear_view_model.dart';
import 'package:rollbound/ui/features/gear/views/gear_screen.dart';
import 'package:rollbound/ui/features/profile/views/profile_screen.dart';

/// Home and Film rolls, over one read of the rolls, behind the bottom bar.
/// Profile, Gear, Film stocks and Settings open from the drawer.
class SignedInScreen extends StatefulWidget {
  const SignedInScreen({
    super.key,
    required this.createViewModel,
    required this.createStocksViewModel,
    required this.createGearViewModel,
    required this.settings,
    required this.user,
    required this.onHelp,
    required this.manageAccount,
  });

  final RollsViewModel Function() createViewModel;
  final StocksViewModel Function() createStocksViewModel;
  final GearViewModel Function() createGearViewModel;

  /// [onProfile] is the tap on who is signed in.
  final Widget Function(BuildContext context, VoidCallback onProfile) settings;
  final SessionUser user;
  final Future<bool> Function() onHelp;
  final WidgetBuilder manageAccount;

  @override
  State<SignedInScreen> createState() => _SignedInScreenState();
}

class _SignedInScreenState extends State<SignedInScreen> {
  late final _rolls = widget.createViewModel();
  late final _stocks = widget.createStocksViewModel();
  late final _gear = widget.createGearViewModel();
  final _search = TextEditingController();
  final _scaffold = GlobalKey<ScaffoldState>();
  int _screen = 0;
  late final AppLifecycleListener _lifecycle;

  @override
  void initState() {
    super.initState();
    _search.addListener(() => _rolls.search = _search.text);
    _rolls.load();
    // Pending changes are sent on return too.
    _lifecycle = AppLifecycleListener(
      onResume: () {
        _rolls.load();
        // Gear and Film stocks keep their own lists, and may be open.
        _gear.loadIdle();
        _loadStocksIdle();
      },
    );
  }

  @override
  void dispose() {
    _lifecycle.dispose();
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

  void _push(WidgetBuilder builder) =>
      Navigator.of(context).push(MaterialPageRoute<void>(builder: builder));

  void _openFromDrawer(VoidCallback open) {
    _scaffold.currentState!.closeDrawer();
    open();
  }

  void _loadStocksIdle() {
    if (!_stocks.fetching) _stocks.load();
  }

  void _openGear() {
    _gear.loadIdle();
    _push((_) => GearScreen(gear: _gear));
  }

  void _openStocks() {
    _loadStocksIdle();
    _push((_) => StocksScreen(stocks: _stocks));
  }

  void _openSettings() =>
      _push((context) => widget.settings(context, _openProfile));

  void _openProfile() => _push(
    (_) => ProfileScreen(
      user: widget.user,
      onGear: _openGear,
      onStocks: _openStocks,
      onManageAccount: () => _push(widget.manageAccount),
      onSettings: _openSettings,
      onHelp: widget.onHelp,
    ),
  );

  Future<void> _openHelp() async {
    final messenger = ScaffoldMessenger.of(context);
    final failed = AppLocalizations.of(context).linkFailed;
    if (await widget.onHelp()) return;
    messenger.showSnackBar(SnackBar(content: Text(failed)));
  }

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    final menuButton = IconButton(
      key: const Key('menu'),
      tooltip: MaterialLocalizations.of(context).openAppDrawerTooltip,
      icon: const Icon(Icons.menu),
      // The screens have their own Scaffold; the drawer covers the bottom bar.
      onPressed: () => _scaffold.currentState!.openDrawer(),
    );
    return DefaultTabController(
      length: rollTabs.length,
      child: Scaffold(
        key: _scaffold,
        drawer: AppDrawer(
          user: widget.user,
          rolls: _rolls,
          onProfile: () => _openFromDrawer(_openProfile),
          onSettings: () => _openFromDrawer(_openSettings),
          onHelp: () => _openFromDrawer(_openHelp),
          onGear: () => _openFromDrawer(_openGear),
          onStocks: () => _openFromDrawer(_openStocks),
        ),
        body: IndexedStack(
          index: _screen,
          children: [
            Builder(
              builder: (context) => HomeScreen(
                rolls: _rolls,
                menuButton: menuButton,
                onOpenStatus: (status) => _openStatus(context, status),
              ),
            ),
            RollsScreen(rolls: _rolls, search: _search, menuButton: menuButton),
          ],
        ),
        bottomNavigationBar: LineNavigationBar(
          selectedIndex: _screen,
          onDestinationSelected: (index) => setState(() => _screen = index),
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
          ],
        ),
      ),
    );
  }
}
