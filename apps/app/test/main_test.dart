import 'dart:async';
import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:material_ui/material_ui.dart';
import 'package:rollbound/app/app.dart';
import 'package:rollbound/shared/config/server_url.dart';
import 'package:rollbound/shared/format/format.dart';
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

/// A roll as `filmRollSchema` in `packages/contracts` sends it.
Map<String, Object?> roll(
  String shortId, [
  Map<String, Object?> fields = const {},
]) => {
  'id': 'id-$shortId',
  'shortId': shortId,
  'createdAt': '2026-01-01T00:00:00.000Z',
  'status': 'inStock',
  'version': 1,
  'filmStockId': 'stock-portra',
  'format': '120',
  'exposureCapacity': null,
  'notes': null,
  'receivedDate': null,
  'source': null,
  'purchasePrice': null,
  'expiryYear': null,
  'expiryMonth': null,
  'shootingIso': null,
  'process': null,
  'developmentLabId': null,
  'developmentLabName': null,
  'selfDeveloped': false,
  'submissionDate': null,
  'pushPull': 0,
  'negativeCode': null,
  'processingNotes': null,
  'developedDate': null,
  'processingCost': null,
  'loading': null,
  'scans': <Object?>[],
  'stock': {
    'id': 'stock-portra',
    'brand': 'Kodak',
    'name': 'Portra 400',
    'manufacturer': 'Eastman',
    'filmType': 'colorNegative',
    'status': 'active',
  },
  ...fields,
};

Map<String, Object?> scan(Map<String, Object?> fields) => {
  'id': 'scan-1',
  'method': 'scanner',
  'labId': null,
  'labName': null,
  'labStatus': null,
  'selfScanned': false,
  'scannerId': null,
  'scannerName': null,
  'scannerStatus': null,
  'scanDate': null,
  'cost': null,
  'notes': null,
  ...fields,
};

Map<String, Object?> loading(String camera) => {
  'id': 'loading-1',
  'cameraId': 'camera-1',
  'cameraTitle': camera,
  'cameraFormat': '120',
  'cameraMountName': null,
  'lenses': <Object?>[],
  'loadedDate': '2026-06-01',
  'unloadedDate': null,
  'exposedFrames': null,
  'shootingNotes': null,
  'open': true,
};

/// The API's routes, as far as the app sees them.
class FakeServer {
  bool online = true;
  bool alive = true;
  bool restores = false;
  String? language;
  bool refusesLink = false;
  final requests = <http.Request>[];
  var rolls = <Map<String, Object?>>[];
  bool rollsFail = false;

  /// Holds the film roll list back until completed.
  Completer<void>? held;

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
      case '/api/film-rolls':
        await held?.future;
        if (!alive || request.headers['cookie'] != _cookie) {
          return http.Response('{}', 401);
        }
        if (rollsFail) return http.Response('{}', 500);
        return http.Response.bytes(utf8.encode(jsonEncode(rolls)), 200);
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
        // Rolls that expire this month or in three months sit on the edge.
        now: () => DateTime(2026, 6, 30, 23),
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
  Finder signedIn() => find.byKey(const Key('account'));

  Future<void> tap(WidgetTester tester, String key) async {
    await tester.tap(find.byKey(Key(key)));
    await tester.pumpAndSettle();
  }

  Future<void> signOut(WidgetTester tester) async {
    await tap(tester, 'account');
    await tap(tester, 'sign-out');
  }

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

    await signOut(tester);
    expect(signedOut(), findsOneWidget);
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
    await signOut(tester);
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
    await signOut(tester);
    expect(locale(tester), 'en');
  });

  Finder row(String shortId) => find.byKey(Key('roll-id-$shortId'));
  Finder within(Finder parent, String key) =>
      find.descendant(of: parent, matching: find.byKey(Key(key)));
  Finder shows(Finder parent, String value) =>
      find.descendant(of: parent, matching: find.textContaining(value));
  String count(WidgetTester tester, String status) =>
      tester.widget<Text>(find.byKey(Key('count-$status'))).data!;
  Future<void> pull(WidgetTester tester, String key) async {
    await tester.fling(find.byKey(Key(key)), const Offset(0, 400), 1000);
    await tester.pumpAndSettle();
  }

  Future<void> search(WidgetTester tester, String value) async {
    await tester.enterText(find.byKey(const Key('search')), value);
    await tester.pumpAndSettle();
  }

  for (final language in ['en', 'vi']) {
    group('rolls in $language', () {
      setUp(() => server.language = language);

      Future<void> openRolls(WidgetTester tester) async {
        await open(tester);
        await signIn(tester);
        expect(locale(tester), language);
      }

      testWidgets('has status tabs with counts, Available first', (
        tester,
      ) async {
        server.rolls = [
          roll('AAAAA1'),
          roll('AAAAA2'),
          roll('LOADED', {'status': 'loaded', 'loading': loading('Mamiya 7')}),
          roll('GONE00', {'status': 'discarded'}),
        ];
        await openRolls(tester);

        final sent = server.requests.last;
        expect((sent.method, sent.url.path), ('GET', '/api/film-rolls'));
        expect(row('AAAAA1'), findsOneWidget);
        expect(row('LOADED'), findsNothing);
        expect(
          {
            for (final status in [
              'inStock',
              'loaded',
              'exposed',
              'sentToLab',
              'developed',
              'discarded',
              'all',
            ])
              status: count(tester, status),
          },
          {
            'inStock': '2',
            'loaded': '1',
            'exposed': '0',
            'sentToLab': '0',
            'developed': '0',
            'discarded': '1',
            'all': '4',
          },
        );

        await tap(tester, 'tab-loaded');
        expect(row('LOADED'), findsOneWidget);
        expect(row('AAAAA1'), findsNothing);
        await tap(tester, 'tab-exposed');
        expect(find.byKey(const Key('rolls-none')), findsOneWidget);
      });

      testWidgets('tells identical rolls apart by short ID', (tester) async {
        server.rolls = [roll('AAAAA1'), roll('AAAAA2')];
        await openRolls(tester);

        expect(shows(row('AAAAA1'), 'AAAAA1'), findsOneWidget);
        expect(shows(row('AAAAA2'), 'AAAAA2'), findsOneWidget);
        // A contract code without a translation shows as it is, not as “Other”.
        expect(shows(row('AAAAA1'), '120'), findsOneWidget);
      });

      testWidgets('searches short ID, stock, camera and lab', (tester) async {
        server.rolls = [
          roll('AAAAA1'),
          roll('BBBBB2', {
            'loading': loading('Mamiya 7'),
            'developmentLabName': 'Corner Lab',
          }),
          roll('CCCCC3', {
            'scans': [
              scan({'labName': 'Pixel Lab'}),
            ],
            'stock': {
              'id': 'stock-hp5',
              'brand': 'Ilford',
              'name': 'HP5',
              'manufacturer': null,
              'filmType': null,
              'status': 'active',
            },
          }),
        ];
        await openRolls(tester);

        for (final (term, found) in [
          ('bbbbb', 'BBBBB2'),
          (' ilford hp5 ', 'CCCCC3'),
          ('mamiya', 'BBBBB2'),
          ('corner lab', 'BBBBB2'),
          ('pixel lab', 'CCCCC3'),
        ]) {
          await search(tester, term);
          expect(row(found), findsOneWidget, reason: term);
          expect(row('AAAAA1'), findsNothing, reason: term);
        }
        await search(tester, 'nothing like it');
        expect(find.byKey(const Key('rolls-none')), findsOneWidget);
      });

      testWidgets('marks expiry with words, by the web rules', (tester) async {
        server.rolls = [
          roll('MAY026', {'expiryYear': 2026, 'expiryMonth': 5}),
          roll('JUN026', {'expiryYear': 2026, 'expiryMonth': 6}),
          roll('SEP026', {'expiryYear': 2026, 'expiryMonth': 9}),
          roll('OCT026', {'expiryYear': 2026, 'expiryMonth': 10}),
          roll('YEAR20', {'expiryYear': 2020}),
          roll('NONE00'),
        ];
        await openRolls(tester);

        const expected = {
          'MAY026': 'expired',
          'JUN026': 'expiresSoon',
          'SEP026': 'expiresSoon',
          'OCT026': null,
          'YEAR20': null,
          'NONE00': null,
        };
        for (final MapEntry(key: shortId, value: status) in expected.entries) {
          await search(tester, shortId);
          for (final badge in ['expired', 'expiresSoon']) {
            final found = within(row(shortId), 'expiry-$badge');
            expect(
              found,
              badge == status ? findsOneWidget : findsNothing,
              reason: '$shortId $badge',
            );
            if (badge == status) {
              expect(
                find.descendant(of: found, matching: find.byType(Text)),
                findsOneWidget,
              );
            }
          }
        }
      });

      testWidgets('shows what a roll records and marks the rest missing', (
        tester,
      ) async {
        tester.view.physicalSize = const Size(800, 6000);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.reset);
        server.rolls = [
          roll('AAAAA1', {
            'status': 'developed',
            'process': 'C-41',
            'exposureCapacity': 36,
            'developmentLabName': 'Corner Lab',
            'purchasePrice': {'amount': '12.50', 'currency': 'USD'},
            'loading': {...loading('Mamiya 7'), 'exposedFrames': 24},
            'scans': [
              scan({'selfScanned': true, 'scannerName': 'Noritsu'}),
            ],
          }),
        ];
        await openRolls(tester);
        await tap(tester, 'tab-developed');
        await tester.tap(row('AAAAA1'));
        await tester.pumpAndSettle();

        Finder field(String name) => find.byKey(Key('field-$name'));
        Finder missing(String name) => within(field(name), 'missing');
        for (final (name, value) in [
          ('exposureCapacity', '36'),
          ('developmentBy', 'Corner Lab'),
          ('process', 'C-41'),
          ('price', formatMoney('12.50', 'USD', language)),
          ('camera', 'Mamiya 7'),
          ('exposedFrames', '24'),
          ('scanner', 'Noritsu'),
        ]) {
          expect(shows(field(name), value), findsOneWidget, reason: name);
          expect(missing(name), findsNothing, reason: name);
        }
        for (final name in [
          'shootingIso',
          'developedDate',
          'expiry',
          'unloadedDate',
          'lenses',
          'scanDate',
        ]) {
          expect(missing(name), findsOneWidget, reason: name);
        }
      });

      testWidgets('leaves out development and scans with nothing recorded', (
        tester,
      ) async {
        tester.view.physicalSize = const Size(800, 6000);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.reset);
        server.rolls = [
          roll('AAAAA1'),
          roll('PUSHED', {'pushPull': 1}),
          roll('SENT00', {'status': 'sentToLab'}),
        ];
        await openRolls(tester);

        for (final (tab, shortId, shown) in [
          ('inStock', 'AAAAA1', false),
          ('inStock', 'PUSHED', true),
          ('sentToLab', 'SENT00', true),
        ]) {
          await tap(tester, 'tab-$tab');
          await tester.tap(row(shortId));
          await tester.pumpAndSettle();
          expect(
            find.byKey(const Key('section-development')),
            shown ? findsOneWidget : findsNothing,
            reason: shortId,
          );
          expect(find.byKey(const Key('section-scans')), findsNothing);
          await tester.tap(find.byType(BackButton));
          await tester.pumpAndSettle();
        }
      });

      testWidgets('picks up web changes on pull to refresh', (tester) async {
        server.rolls = [roll('AAAAA1')];
        await openRolls(tester);
        server.rolls = [roll('AAAAA1'), roll('BBBBB2')];
        await pull(tester, 'rolls-inStock');
        expect(row('BBBBB2'), findsOneWidget);

        await tester.tap(row('BBBBB2'));
        await tester.pumpAndSettle();
        server.rolls = [
          roll('BBBBB2', {'source': 'B&H'}),
        ];
        await pull(tester, 'roll-details');
        expect(shows(find.byKey(const Key('field-source')), 'B&H'), findsOne);

        server.rolls = [];
        await pull(tester, 'roll-details');
        expect(find.byKey(const Key('roll-gone')), findsOneWidget);
      });

      testWidgets('tells loading, failed and empty apart', (tester) async {
        server.held = Completer();
        await open(tester);
        await tester.enterText(find.byKey(const Key('email')), 'a@example.com');
        await tester.enterText(find.byKey(const Key('password')), 'right');
        await tester.tap(find.byKey(const Key('sign-in')));
        for (var frame = 0; frame < 5; frame++) {
          await tester.pump(const Duration(milliseconds: 200));
        }
        expect(find.byKey(const Key('rolls-loading')), findsOneWidget);
        expect(find.byKey(const Key('rolls-empty')), findsNothing);

        server.rollsFail = true;
        server.held!.complete();
        await tester.pumpAndSettle();
        expect(find.byKey(const Key('rolls-failed')), findsOneWidget);
        expect(find.byKey(const Key('rolls-empty')), findsNothing);
        expect(signedIn(), findsOneWidget);

        server.rollsFail = false;
        await tap(tester, 'retry');
        expect(find.byKey(const Key('rolls-empty')), findsOneWidget);
        expect(find.byKey(const Key('rolls-failed')), findsNothing);
      });

      testWidgets('keeps the rolls when a refresh fails', (tester) async {
        server.rolls = [roll('AAAAA1')];
        await openRolls(tester);
        server.rollsFail = true;
        await pull(tester, 'rolls-inStock');

        expect(row('AAAAA1'), findsOneWidget);
        expect(find.byKey(const Key('refresh-failed')), findsOneWidget);
      });

      testWidgets('asks to sign in again when the session has ended', (
        tester,
      ) async {
        server.rolls = [roll('AAAAA1')];
        await openRolls(tester);
        await tester.tap(row('AAAAA1'));
        await tester.pumpAndSettle();
        server.alive = false;
        await pull(tester, 'roll-details');

        expect(signedOut(), findsOneWidget);
      });
    });
  }

  test('a release build accepts only https', () {
    expect(
      () => parseServerUrl('http://roll.example', release: true),
      throwsStateError,
    );
    expect(() => parseServerUrl('', release: false), throwsStateError);
    expect(parseServerUrl('http://localhost:3000', release: false).port, 3000);
  });
}
