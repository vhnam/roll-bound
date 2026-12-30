import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:material_ui/material_ui.dart';
import 'package:rollbound/app/app.dart';
import 'package:rollbound/shared/config/server_url.dart';
import 'package:rollbound/shared/session/google_auth.dart';

const _cookie = 'better-auth.session_token=secret';

class FakeGoogle implements GoogleAuth {
  String? token = 'google-token';
  bool signedOut = false;

  @override
  String get clientId => 'web-client';

  @override
  Future<String?> idToken() async => token;

  @override
  Future<void> signOut() async => signedOut = true;
}

/// The API's auth routes, as far as the app sees them.
class FakeServer {
  bool online = true;
  bool alive = true;
  bool restores = false;
  String? language;
  bool refusesLink = false;
  final requests = <http.Request>[];

  late final client = MockClient((request) async {
    requests.add(request);
    if (!online) throw http.ClientException('offline');
    switch (request.url.path) {
      case '/api/auth/sign-in/email':
        final body = jsonDecode(request.body) as Map<String, dynamic>;
        if (body['password'] != 'right') return http.Response('{}', 401);
        alive = true;
        return http.Response(
          '{}',
          200,
          headers: {
            'set-cookie': [
              '$_cookie; Path=/; Expires=Wed, 09 Jun 2100 10:18:14 GMT; HttpOnly',
              if (restores) 'roll_bound.restored=1; Max-Age=300; Path=/',
            ].join(','),
          },
        );
      case '/api/auth/sign-in/social':
        if (refusesLink) {
          return http.Response('{"code":"OAUTH_LINK_ERROR"}', 401);
        }
        alive = true;
        return http.Response('{}', 200, headers: {'set-cookie': _cookie});
      case '/api/auth/get-session':
        final signedIn = alive && request.headers['cookie'] == _cookie;
        return http.Response(
          jsonEncode(
            signedIn
                ? {
                    'user': {'email': 'a@example.com', 'language': language},
                  }
                : null,
          ),
          200,
        );
      case '/api/auth/sign-out':
        alive = false;
        return http.Response('{}', 200);
      default:
        return http.Response('{}', 404);
    }
  });
}

void main() {
  late FakeServer server;
  late FakeGoogle google;

  setUp(() {
    server = FakeServer();
    google = FakeGoogle();
    FlutterSecureStorage.setMockInitialValues({});
  });

  Future<void> open(WidgetTester tester) async {
    // A new key each time: the app starts again, as after being closed.
    await tester.pumpWidget(
      MainApp(
        key: UniqueKey(),
        serverUrl: Uri.parse('https://roll.example'),
        client: server.client,
        google: google,
      ),
    );
    await tester.pumpAndSettle();
  }

  Future<void> signIn(WidgetTester tester, {String password = 'right'}) async {
    await tester.enterText(find.byKey(const Key('email')), ' a@example.com ');
    await tester.enterText(find.byKey(const Key('password')), password);
    await tester.tap(find.byKey(const Key('sign-in')));
    await tester.pumpAndSettle();
  }

  Finder signedOut() => find.byKey(const Key('sign-in'));
  Finder signedIn() => find.byKey(const Key('sign-out'));
  String locale(WidgetTester tester) =>
      Localizations.localeOf(tester.element(find.byType(Scaffold).first))
          .languageCode;

  testWidgets('signs in with the web origin and stays signed in', (
    tester,
  ) async {
    await open(tester);
    await signIn(tester);

    expect(signedIn(), findsOneWidget);
    final sent = server.requests.first;
    expect(sent.headers['origin'], 'https://roll.example');
    expect(jsonDecode(sent.body)['email'], 'a@example.com');

    await open(tester);
    expect(signedIn(), findsOneWidget);
  });

  Future<void> useGoogle(WidgetTester tester) async {
    await tester.tap(find.byKey(const Key('google')));
    await tester.pumpAndSettle();
  }

  testWidgets('signs in and out with Google', (tester) async {
    await open(tester);
    await useGoogle(tester);

    expect(signedIn(), findsOneWidget);
    expect(jsonDecode(server.requests.first.body), {
      'provider': 'google',
      'idToken': {'token': 'google-token'},
    });

    await tester.tap(signedIn());
    await tester.pumpAndSettle();
    expect(google.signedOut, isTrue);
  });

  testWidgets('a cancelled Google sign-in shows no error', (tester) async {
    google.token = null;
    await open(tester);
    await useGoogle(tester);

    expect(server.requests, isEmpty);
    expect(signedOut(), findsOneWidget);
    expect(find.byKey(const Key('failure-googleFailed')), findsNothing);
  });

  testWidgets('sends a password account to its password', (tester) async {
    server.refusesLink = true;
    await open(tester);
    await useGoogle(tester);

    expect(find.byKey(const Key('failure-usePassword')), findsOneWidget);
  });

  testWidgets('refuses wrong credentials', (tester) async {
    await open(tester);
    await signIn(tester, password: 'wrong');

    expect(find.byKey(const Key('failure-wrongCredentials')), findsOneWidget);
    expect(signedOut(), findsOneWidget);
  });

  testWidgets('sign-out forgets the session, even offline', (tester) async {
    await open(tester);
    await signIn(tester);
    server.online = false;
    await tester.tap(signedIn());
    await tester.pumpAndSettle();
    server.online = true;

    await open(tester);
    expect(signedOut(), findsOneWidget);
    expect(await const FlutterSecureStorage().read(key: 'cookies'), isNull);
  });

  testWidgets('returns to sign-in when the session has ended', (tester) async {
    await open(tester);
    await signIn(tester);
    server.alive = false;
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    await tester.pumpAndSettle();

    expect(signedOut(), findsOneWidget);
  });

  testWidgets('offers a retry when the server cannot be reached', (
    tester,
  ) async {
    await open(tester);
    await signIn(tester);
    server.online = false;
    await open(tester);
    expect(signedOut(), findsNothing);

    server.online = true;
    await tester.tap(find.byKey(const Key('retry')));
    await tester.pumpAndSettle();
    expect(signedIn(), findsOneWidget);
  });

  testWidgets('says that an archived account was restored', (tester) async {
    server.restores = true;
    await open(tester);
    await signIn(tester);

    expect(find.byKey(const Key('restored')), findsOneWidget);
  });

  testWidgets('follows the account language, else the phone', (tester) async {
    tester.platformDispatcher.localesTestValue = const [Locale('vi', 'VN')];
    addTearDown(tester.platformDispatcher.clearLocalesTestValue);
    await open(tester);
    expect(locale(tester), 'vi');

    server.language = 'en';
    await signIn(tester);
    expect(locale(tester), 'en');

    // Signed-out screens keep the last language.
    await tester.tap(signedIn());
    await tester.pumpAndSettle();
    expect(locale(tester), 'en');
  });

  test('a release build accepts only https', () {
    expect(
      () => parseServerUrl('http://roll.example', release: true),
      throwsStateError,
    );
    expect(() => parseServerUrl('', release: false), throwsStateError);
    expect(parseServerUrl('http://localhost:3000', release: false).port, 3000);
  });
}
