import 'package:http/http.dart' as http;
import 'package:material_ui/material_ui.dart';
import 'package:rollbound/app/unreachable_screen.dart';
import 'package:rollbound/features/account/account_screen.dart';
import 'package:rollbound/features/auth/sign_in_screen.dart';
import 'package:rollbound/features/film_rolls/rolls_screen.dart';
import 'package:rollbound/shared/l10n/app_localizations.dart';
import 'package:rollbound/shared/session/google_auth.dart';
import 'package:rollbound/shared/session/session.dart';
import 'package:rollbound/shared/theme/theme.dart';

class MainApp extends StatefulWidget {
  const MainApp({
    super.key,
    required this.serverUrl,
    required this.client,
    required this.google,
    this.now = DateTime.now,
  });

  final Uri serverUrl;
  final http.Client client;
  final GoogleAuth google;

  /// Today, for expiry.
  final DateTime Function() now;

  @override
  State<MainApp> createState() => _MainAppState();
}

class _MainAppState extends State<MainApp> {
  late final _session = Session(
    serverUrl: widget.serverUrl,
    client: widget.client,
    google: widget.google,
  );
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
    _session.start();
  }

  @override
  void dispose() {
    _lifecycle.dispose();
    _session.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: _session,
      builder: (context, _) => MaterialApp(
        // Signing out must also close the screens opened on top.
        key: ValueKey(_session.status == SessionStatus.signedIn),
        title: 'Rollbound',
        theme: lightTheme,
        darkTheme: darkTheme,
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
          SessionStatus.unreachable => UnreachableScreen(session: _session),
          SessionStatus.signedOut => SignInScreen(session: _session),
          SessionStatus.signedIn => RollsScreen(
            session: _session,
            now: widget.now,
            account: (_) => AccountScreen(session: _session),
          ),
        },
      ),
    );
  }
}
