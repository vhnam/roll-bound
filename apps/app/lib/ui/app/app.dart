import 'package:rollbound/config/website_page.dart';
import 'package:rollbound/data/services/api_client.dart';
import 'package:rollbound/data/repositories/film_roll_repository.dart';
import 'package:rollbound/data/repositories/film_stock_repository.dart';
import 'package:rollbound/data/repositories/gear_repository.dart';
import 'package:rollbound/data/repositories/roll_queue.dart';
import 'package:rollbound/data/repositories/saved_copy.dart';
import 'package:rollbound/data/services/local_store.dart';
import 'package:rollbound/ui/features/gear/view_models/gear_view_model.dart';
import 'package:rollbound/domain/models/session.dart';
import 'package:rollbound/ui/features/auth/view_models/sign_in_view_model.dart';
import 'package:rollbound/ui/features/film_rolls/view_models/rolls_view_model.dart';
import 'package:rollbound/ui/features/film_stocks/view_models/stocks_view_model.dart';
import 'package:http/http.dart' as http;
import 'package:material_ui/material_ui.dart';
import 'package:rollbound/ui/app/other_account_screen.dart';
import 'package:rollbound/ui/app/unreachable_screen.dart';
import 'package:rollbound/ui/features/settings/views/settings_screen.dart';
import 'package:rollbound/ui/features/profile/view_models/manage_account_view_model.dart';
import 'package:rollbound/ui/features/profile/views/manage_account_screen.dart';
import 'package:rollbound/ui/features/auth/views/sign_in_screen.dart';
import 'package:rollbound/ui/app/signed_in_screen.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';
import 'package:rollbound/data/services/google_auth.dart';
import 'package:rollbound/data/repositories/session_repository.dart';
import 'package:rollbound/data/repositories/theme_repository.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:rollbound/ui/core/design/theme.dart';
import 'package:rollbound/ui/core/stock_link.dart';
import 'package:rollbound/ui/features/film_stocks/views/stock_screen.dart';

class MainApp extends StatefulWidget {
  const MainApp({
    super.key,
    required this.serverUrl,
    required this.client,
    this.store,
    required this.google,
    required this.landingUrl,
    this.openUrl = _openInBrowser,
    this.now = DateTime.now,
  });

  final Uri serverUrl;
  final http.Client client;
  final LocalStore? store;
  final GoogleAuth google;

  /// The website, which has the legal pages.
  final Uri landingUrl;

  /// False, or an error, when the phone could not open it.
  final Future<bool> Function(Uri) openUrl;

  static Future<bool> _openInBrowser(Uri url) =>
      launchUrl(url, mode: LaunchMode.externalApplication);

  /// Today, for expiry.
  final DateTime Function() now;

  @override
  State<MainApp> createState() => _MainAppState();
}

class _MainAppState extends State<MainApp> {
  // The app's dependencies, wired by hand.
  late final _api = ApiClient(
    serverUrl: widget.serverUrl,
    client: widget.client,
  );
  late final _copy = SavedCopy(
    api: _api,
    store: widget.store ?? FileStore(logbookFolder),
    now: widget.now,
  );
  late final _session = SessionRepository(
    api: _api,
    google: widget.google,
    copy: _copy,
  );
  late final _stocks = FilmStockRepository(_api, _copy);
  late final _queue = RollQueue(api: _api, copy: _copy);
  late final _gear = GearRepository(_copy, _queue);

  /// Said before what is not yet sent is removed; null when there is nothing.
  String? _unsentWarning(AppLocalizations text) => _queue.unreadable
      ? text.unreadableLost
      : _queue.count > 0
      ? text.unsentLost(_queue.count)
      : null;
  final _theme = ThemeRepository();
  late final AppLifecycleListener _lifecycle;

  @override
  void initState() {
    super.initState();
    // The session may have ended while the app was away.
    _lifecycle = AppLifecycleListener(
      onResume: () {
        if (_session.status == SessionStatus.signedIn) _session.refresh();
      },
    );
    _theme.load();
    _session.start();
  }

  @override
  void dispose() {
    _lifecycle.dispose();
    _session.dispose();
    _queue.dispose();
    _theme.dispose();
    super.dispose();
  }

  Future<bool> _openPage(WebsitePage page) async {
    try {
      return await widget.openUrl(widget.landingUrl.resolve(page.path));
    } catch (_) {
      return false;
    }
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: Listenable.merge([_session, _theme]),
      builder: (context, _) => StockLink(
        // A view model of its own: the details read the stock by its ID.
        open: (context, id) =>
            openStock(context, StocksViewModel(repository: _stocks), id),
        child: MaterialApp(
          // Signing out must also close the screens opened on top.
          key: ValueKey(_session.status == SessionStatus.signedIn),
          title: 'Rollbound',
          theme: lightTheme,
          darkTheme: darkTheme,
          themeMode: _theme.value,
          // Null follows the phone, and English when it has neither language.
          locale: _session.language == null ? null : Locale(_session.language!),
          supportedLocales: const [Locale('en'), Locale('vi')],
          localizationsDelegates: const [
            AppLocalizations.delegate,
            ...GlobalMaterialLocalizations.delegates,
          ],
          home: switch (_session.status) {
            SessionStatus.starting => const Scaffold(
              body: Center(child: CircularProgressIndicator()),
            ),
            SessionStatus.unreachable => UnreachableScreen(
              onRetry: _session.refresh,
            ),
            SessionStatus.otherAccount => OtherAccountScreen(
              unsent: _session.othersUnsent,
              onDiscard: _session.discardOthers,
              onKeep: _session.keepOthers,
            ),
            SessionStatus.signedOut => SignInScreen(
              createViewModel: () => SignInViewModel(_session),
            ),
            SessionStatus.signedIn => SignedInScreen(
              createViewModel: () => RollsViewModel(
                repository: FilmRollRepository(_copy, _queue),
                queue: _queue,
                stockRepository: _stocks,
                gearRepository: _gear,
                session: _session,
                now: widget.now,
              ),
              createStocksViewModel: () => StocksViewModel(repository: _stocks),
              createGearViewModel: () => GearViewModel(repository: _gear),
              user: _session.user,
              onHelp: () => _openPage(WebsitePage.help),
              manageAccount: (_) => ManageAccountScreen(
                user: _session.user,
                createViewModel: () => ManageAccountViewModel(_session),
                unsentWarning: _unsentWarning,
              ),
              settings: (_, onProfile) => SettingsScreen(
                onProfile: onProfile,
                user: _session.user,
                theme: _theme,
                onTheme: _theme.choose,
                onLanguage: _session.setLanguage,
                onTerms: () => _openPage(WebsitePage.terms),
                onPrivacy: () => _openPage(WebsitePage.privacy),
                onSignOut: _session.signOut,
                unsentWarning: _unsentWarning,
              ),
            ),
          },
        ),
      ),
    );
  }
}
