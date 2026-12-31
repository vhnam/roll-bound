import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:http/http.dart' as http;
import 'package:material_ui/material_ui.dart';
import 'package:rollbound/ui/app/app.dart';
import 'package:rollbound/config/server_url.dart';
import 'package:rollbound/data/services/google_auth.dart';
import 'package:rollbound/data/services/local_store.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  // Lists the fonts' licenses in Flutter's license page.
  LicenseRegistry.addLicense(() async* {
    for (final font in ['geist-mono', 'space-grotesk']) {
      yield LicenseEntryWithLineBreaks([
        font,
      ], await rootBundle.loadString('assets/fonts/$font-ofl.txt'));
    }
  });
  runApp(
    MainApp(
      serverUrl: parseServerUrl(
        const String.fromEnvironment('SERVER_URL'),
        release: kReleaseMode,
      ),
      landingUrl: parseServerUrl(
        const String.fromEnvironment('LANDING_URL'),
        release: kReleaseMode,
        name: 'LANDING_URL',
      ),
      client: http.Client(),
      store: FileStore(logbookFolder),
      google: GoogleAuth(clientId: _googleClientId()),
    ),
  );
}

String _googleClientId() {
  const id = String.fromEnvironment('GOOGLE_ANDROID_CLIENT_ID');
  if (id.isEmpty) throw StateError('GOOGLE_ANDROID_CLIENT_ID is not set.');
  return id;
}
