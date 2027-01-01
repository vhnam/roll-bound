import 'dart:async';
import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:material_ui/material_ui.dart';
import 'package:rollbound/ui/app/app.dart';
import 'package:rollbound/config/server_url.dart';
import 'package:rollbound/ui/core/format.dart';
import 'package:rollbound/data/services/google_auth.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';

import 'memory_store.dart';

const _cookie = 'better-auth.session_token=secret';

final _uuid = RegExp(
  r'^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$',
);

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

/// A camera with the fields the app reads of `cameraSchema`.
Map<String, Object?> camera(
  String id,
  String nickname, [
  Map<String, Object?> fields = const {},
]) => {
  'id': id,
  'ownership': 'owned',
  'nickname': nickname,
  'brand': 'Brand',
  'model': 'Model',
  'format': '120',
  'favorite': false,
  'loaded': false,
  'shutterSpeeds': <String>[],
  'hasBulb': false,
  'hasTime': false,
  ...fields,
};

/// A lens with the fields the app reads of `lensSchema`.
Map<String, Object?> lens(
  String id, [
  Map<String, Object?> fields = const {},
]) => {
  'id': id,
  'ownership': 'owned',
  'nickname': id,
  'brand': 'Brand',
  'model': 'Model',
  'mountId': 'mount-m',
  'focalMinMm': 50,
  'focalMaxMm': 50,
  'maxApertureWide': 2,
  'maxApertureTele': null,
  'favorite': false,
  'apertures': <num>[],
  ...fields,
};

/// A lab as `labListItemSchema` sends it, with the fields the app reads.
Map<String, Object?> lab(
  String id,
  String name, [
  Map<String, Object?> fields = const {},
]) => {
  'id': id,
  'name': name,
  'scope': 'public',
  'status': 'active',
  'favorite': false,
  'operatingStatus': 'open',
  'developmentProcesses': null,
  'pushPull': 'unknown',
  'city': null,
  'country': null,
  ...fields,
};

/// A stock with the fields the app reads of `filmStockSchema`.
Map<String, Object?> stock(
  String id,
  String name, [
  Map<String, Object?> fields = const {},
]) => {
  'id': id,
  'brand': 'Kodak',
  'name': name,
  'scope': 'public',
  'status': 'active',
  'formatFamily': 'still',
  'formats': ['135', '120'],
  'motionPictureFormats': <String>[],
  ...fields,
};

/// The API's routes, as far as the app sees them.
class FakeServer {
  bool online = true;
  String userId = 'user-1';
  bool sessionFails = false;
  bool alive = true;
  bool restores = false;
  String? language;
  bool languageFails = false;
  bool refusesLink = false;

  /// Null for an account made with Google alone.
  String? password = 'right';
  String role = 'user';
  final requests = <http.Request>[];
  var rolls = <Map<String, Object?>>[];
  var cameras = <Map<String, Object?>>[camera('camera-1', 'Mamiya 7')];
  var lenses = <Map<String, Object?>>[];
  bool lensesFail = false;
  bool rollsFail = false;
  bool camerasFail = false;
  var labs = <Map<String, Object?>>[lab('lab-1', 'Film Lab')];
  bool labsFail = false;
  var scanners = <Map<String, Object?>>[];
  var stocks = <Map<String, Object?>>[stock('stock-portra', 'Portra 400')];
  bool stocksFail = false;

  /// Stocks that only their own route answers, by ID.
  var otherStocks = <String, Map<String, Object?>>{};
  bool stockFails = false;

  /// Holds the film roll list back until completed.
  Completer<void>? held;

  /// Holds the next add back, before the server applies or loses it.
  Completer<void>? heldAdd;

  /// Holds the session back; it answers as of when it was asked.
  Completer<void>? heldSession;

  /// Holds the sign-out answer back; the session has ended when it was asked.
  Completer<void>? heldSignOut;

  /// Holds the language answer back.
  Completer<void>? heldLanguage;

  /// Holds the archive answer back.
  Completer<void>? heldArchive;

  /// Answers the email sign-in with this status instead.
  int? signInStatus;

  /// Holds the camera list back; it answers as of when it was asked.
  Completer<void>? heldCameras;

  late final client = MockClient((request) async {
    requests.add(request);
    if (!online) throw http.ClientException('offline');
    switch (request.url.path) {
      case '/api/auth/sign-in/email':
        if (signInStatus case final status?) return http.Response('', status);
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
        if (sessionFails) return http.Response('{}', 500);
        final signedIn = alive && request.headers['cookie'] == _cookie;
        final session = http.Response(
          jsonEncode(
            signedIn
                ? {
                    'user': {
                      'id': userId,
                      'name': 'Ada Lovelace',
                      'email': 'a@example.com',
                      'language': language,
                      'role': role,
                    },
                  }
                : null,
          ),
          200,
        );
        await heldSession?.future;
        return session;
      case '/api/auth/sign-out':
        alive = false;
        await heldSignOut?.future;
        return http.Response(
          '{}',
          200,
          headers: {'set-cookie': 'better-auth.session_token=; Max-Age=0'},
        );
      case '/api/auth/list-accounts':
        return http.Response(
          jsonEncode([
            {'providerId': 'google'},
            if (password != null) {'providerId': 'credential'},
          ]),
          200,
        );
      case '/api/auth/change-password':
        final body = jsonDecode(request.body) as Map<String, dynamic>;
        if (body['currentPassword'] != password) {
          return http.Response('{"code":"INVALID_PASSWORD"}', 400);
        }
        password = body['newPassword'] as String;
        return http.Response('{}', 200);
      case '/api/account/password':
        password = (jsonDecode(request.body) as Map)['newPassword'] as String;
        return http.Response('', 204);
      case '/api/account/archive':
        alive = false;
        final hold = heldArchive;
        heldArchive = null;
        await hold?.future;
        return http.Response('', 204);
      case '/api/auth/delete-user':
        if ((jsonDecode(request.body) as Map)['password'] != password) {
          return http.Response('{"code":"INVALID_PASSWORD"}', 400);
        }
        alive = false;
        return http.Response('{}', 200);
      case '/api/account/language':
        if (!alive) return http.Response('{}', 401);
        if (languageFails) return http.Response('{}', 500);
        language = (jsonDecode(request.body) as Map)['language'] as String;
        await heldLanguage?.future;
        return http.Response('', 204);
      case '/api/film-rolls':
        await held?.future;
        if (!alive || request.headers['cookie'] != _cookie) {
          return http.Response('{}', 401);
        }
        if (request.method == 'POST') {
          final hold = heldAdd;
          heldAdd = null;
          await hold?.future;
          return _add(jsonDecode(request.body));
        }
        if (rollsFail) return http.Response('{}', 500);
        return http.Response.bytes(utf8.encode(jsonEncode(rolls)), 200);
      case '/api/scanners':
        return http.Response.bytes(utf8.encode(jsonEncode(scanners)), 200);
      case '/api/film-stocks':
        if (!alive) return http.Response('{}', 401);
        if (stocksFail) return http.Response('{}', 500);
        return http.Response.bytes(utf8.encode(jsonEncode(stocks)), 200);
      case '/api/gear/lenses':
        if (!alive) return http.Response('{}', 401);
        if (lensesFail) return http.Response('{}', 500);
        return http.Response.bytes(utf8.encode(jsonEncode(lenses)), 200);
      case '/api/labs':
        if (labsFail) return http.Response('{}', 500);
        return http.Response.bytes(utf8.encode(jsonEncode(labs)), 200);
      case '/api/gear/cameras':
        if (!alive) return http.Response('{}', 401);
        if (camerasFail) return http.Response('{}', 500);
        final body = jsonEncode(cameras);
        await heldCameras?.future;
        return http.Response(body, 200);
      default:
        final path = request.url.pathSegments;
        if (path.length == 3 && path[1] == 'film-stocks') {
          if (stockFails) return http.Response('{}', 500);
          final body = jsonEncode(otherStocks[path.last]);
          return http.Response.bytes(utf8.encode(body), 200);
        }
        if (path.length == 4 && path.last == 'actions') {
          final answer = _act(path[2], jsonDecode(request.body));
          final hold = heldAction;
          heldAction = null;
          await hold?.future;
          return answer;
        }
        return http.Response('{}', 404);
    }
  });

  /// The bodies of the actions sent.
  List<Map<String, dynamic>> get actions => [
    for (final request in requests)
      if (request.url.path.endsWith('/actions'))
        jsonDecode(request.body) as Map<String, dynamic>,
  ];

  /// The bodies of the adds sent.
  List<Map<String, dynamic>> get adds => [
    for (final request in requests)
      if (request.method == 'POST' && request.url.path == '/api/film-rolls')
        jsonDecode(request.body) as Map<String, dynamic>,
  ];

  /// Loses the request, before or after the server has applied it.
  bool loseNext = false;
  bool loseNextAnswer = false;

  /// Answers the next action with this instead.
  http.Response? refusal;

  /// Holds the next action's answer back; it is applied when asked.
  Completer<void>? heldAction;

  /// `POST /api/film-rolls`: all the rolls or none, and no ID twice.
  http.Response _add(Map<String, dynamic> body) {
    if (loseNext) {
      loseNext = false;
      throw http.ClientException('lost');
    }
    if (refusal case final answer?) {
      refusal = null;
      return answer;
    }
    final ids = (body['ids'] as List).cast<String>();
    if (rolls.any((roll) => ids.contains(roll['id']))) {
      return http.Response('{"code":"ID_IN_USE","message":"Used."}', 409);
    }
    final added = [
      for (final (index, id) in ids.indexed)
        roll('NEW$index', {
          'id': id,
          for (final key in const [
            'filmStockId',
            'format',
            'exposureCapacity',
            'expiryYear',
            'expiryMonth',
            'source',
            'purchasePrice',
          ])
            key: body[key],
        }),
    ];
    rolls = [...rolls, ...added];
    if (loseNextAnswer) {
      loseNextAnswer = false;
      throw http.ClientException('lost');
    }
    return http.Response.bytes(utf8.encode(jsonEncode(added)), 201);
  }

  /// The refusals of `planAction` and the date rules of the service.
  http.Response? _refused(
    Map<String, Object?> found,
    Map<String, dynamic> body,
  ) {
    const actions = {
      'inStock': ['load', 'discard'],
      'loaded': ['unload', 'discard'],
      'exposed': ['sendToLab', 'markDeveloped', 'discard'],
      'sentToLab': ['markDeveloped', 'addScan', 'discard'],
      'developed': ['addScan', 'discard'],
      'discarded': ['returnToStock'],
    };
    http.Response invalid(String field) => http.Response(
      '{"code":"INVALID_INPUT","fields":{"$field":"No."}}',
      400,
    );
    if (!actions[found['status']]!.contains(body['action'])) {
      return http.Response('{"code":"INVALID_STATUS"}', 409);
    }
    bool before(Object? first, Object? second) =>
        first is String && second is String && first.compareTo(second) < 0;
    final developed = body['developedDate'];
    return switch (body['action']) {
      'unload'
          when before(
            body['unloadedDate'],
            (found['loading'] as Map?)?['loadedDate'],
          ) =>
        invalid('unloadedDate'),
      'discard'
          when [found['notes'], body['reason']].nonNulls.join('\n\n').length >
              2000 =>
        invalid('reason'),
      'sendToLab' || 'markDeveloped'
          when before(developed, body['submissionDate']) ||
              (found['scans'] as List).any(
                (scan) => before((scan as Map)['scanDate'], developed),
              ) =>
        invalid('developedDate'),
      'addScan'
          when before(
            (body['scan'] as Map)['scanDate'],
            found['developedDate'],
          ) =>
        invalid('scanDate'),
      _ => null,
    };
  }

  /// `POST /api/film-rolls/{id}/actions`, as far as the app relies on it: the
  /// version is checked first, and nothing is applied twice.
  http.Response _act(String id, Map<String, dynamic> body) {
    if (loseNext) {
      loseNext = false;
      throw http.ClientException('lost');
    }
    if (refusal case final answer?) {
      refusal = null;
      return answer;
    }
    final index = rolls.indexWhere((roll) => roll['id'] == id);
    final found = rolls[index];
    if (found['version'] != body['expectedVersion']) {
      return http.Response('{"code":"STALE_VERSION","message":"Stale."}', 409);
    }
    if (_refused(found, body) case final answer?) return answer;
    if (body['action'] == 'load' &&
        rolls.any(
          (other) => switch (other['loading']) {
            {'open': true, 'cameraId': final camera} =>
              camera == body['cameraId'],
            _ => false,
          },
        )) {
      return http.Response('{"code":"CAMERA_IN_USE","message":"Used."}', 409);
    }
    rolls[index] = {
      ...found,
      'version': (found['version'] as int) + 1,
      ...switch (body['action']) {
        'load' => {
          'status': 'loaded',
          'shootingIso': body['shootingIso'],
          'loading': {
            ...loading('Mamiya 7'),
            'id': body['sessionId'],
            'cameraId': body['cameraId'],
            'loadedDate': body['loadedDate'],
            'lenses': [
              for (final id in (body['lensIds'] ?? const []) as List)
                {'id': id, 'title': id, 'mountName': null},
            ],
          },
        },
        'unload' => {
          'status': 'exposed',
          'loading': {
            ...found['loading'] as Map<String, Object?>,
            'unloadedDate': body['unloadedDate'],
            'exposedFrames': body['exposedFrames'],
            'shootingNotes': body['shootingNotes'],
            'open': false,
          },
        },
        'sendToLab' || 'markDeveloped' => {
          'status': body['action'] == 'sendToLab' ? 'sentToLab' : 'developed',
          for (final key in const [
            'developmentLabId',
            'selfDeveloped',
            'submissionDate',
            'process',
            'pushPull',
            'negativeCode',
            'processingNotes',
            'developedDate',
            'processingCost',
          ])
            key: body[key],
          'developmentLabName': labs
              .where((lab) => lab['id'] == body['developmentLabId'])
              .firstOrNull?['name'],
        },
        'discard' => {
          'status': 'discarded',
          'notes': [found['notes'], body['reason']].nonNulls.join('\n\n'),
          if (found['status'] == 'loaded')
            'loading': {
              ...found['loading'] as Map<String, Object?>,
              'unloadedDate': body['unloadedDate'],
              'open': false,
            },
        },
        'returnToStock' => {'status': 'inStock'},
        'addScan' => {
          'scans': [...(found['scans'] as List), scan(body['scan'])],
        },
        _ => throw StateError('action ${body['action']}'),
      },
    };
    if (loseNextAnswer) {
      loseNextAnswer = false;
      throw http.ClientException('lost');
    }
    return http.Response.bytes(utf8.encode(jsonEncode(rolls[index])), 200);
  }
}

void main() {
  late FakeServer server;
  late FakeGoogle google;
  late List<Uri> opened;
  late MemoryStore store;
  late DateTime time;

  setUp(() {
    server = FakeServer();
    google = FakeGoogle();
    opened = [];
    store = MemoryStore();
    // Rolls that expire this month or in three months sit on the edge.
    time = DateTime(2026, 6, 30, 23);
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
        landingUrl: Uri.parse('https://site.example'),
        openUrl: (url) async {
          opened.add(url);
          return true;
        },
        store: store,
        now: () => time,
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
  Finder signedIn() => find.byKey(const Key('menu'));

  Future<void> tap(WidgetTester tester, String key) async {
    await tester.tap(find.byKey(Key(key)));
    await tester.pumpAndSettle();
  }

  Future<void> signOut(WidgetTester tester) async {
    await tap(tester, 'menu');
    await tap(tester, 'settings');
    await tester.scrollUntilVisible(
      find.byKey(const Key('sign-out')),
      200,
      scrollable: find.byType(Scrollable).last,
    );
    await tester.pumpAndSettle();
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
    server.rollsFail = true;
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

  testWidgets('changes the language at once and saves it to the account', (
    tester,
  ) async {
    await open(tester);
    await signIn(tester);
    await tap(tester, 'menu');
    await tap(tester, 'settings');
    await tap(tester, 'language-vi');

    expect(locale(tester), 'vi');
    final sent = server.requests.last;
    expect((sent.method, sent.url.path), ('PUT', '/api/account/language'));
    expect(sent.headers['origin'], 'https://roll.example');
    expect(jsonDecode(sent.body), {'language': 'vi'});

    // A restart without a connection still has it.
    server.online = false;
    await open(tester);
    expect(locale(tester), 'vi');
  });

  testWidgets('keeps the chosen theme, after signing out too', (tester) async {
    ThemeMode? mode() =>
        tester.widget<MaterialApp>(find.byType(MaterialApp)).themeMode;
    await open(tester);
    await signIn(tester);
    await tap(tester, 'menu');
    await tap(tester, 'settings');
    await tap(tester, 'theme-dark');
    expect(mode(), ThemeMode.dark);

    await tester.scrollUntilVisible(
      find.byKey(const Key('sign-out')),
      200,
      scrollable: find.byType(Scrollable).last,
    );
    await tester.pumpAndSettle();
    await tap(tester, 'sign-out');
    await open(tester);
    expect(mode(), ThemeMode.dark);
  });

  testWidgets("opens the website's terms of service", (tester) async {
    await open(tester);
    await signIn(tester);
    await tap(tester, 'menu');
    await tap(tester, 'settings');
    await tester.scrollUntilVisible(
      find.byKey(const Key('terms')),
      200,
      scrollable: find.byType(Scrollable).last,
    );
    await tester.pumpAndSettle();
    await tap(tester, 'terms');

    expect(opened, [Uri.parse('https://site.example/terms')]);
  });

  testWidgets("opens the website's privacy policy", (tester) async {
    await open(tester);
    await signIn(tester);
    await tap(tester, 'menu');
    await tap(tester, 'settings');
    await tester.scrollUntilVisible(
      find.byKey(const Key('privacy')),
      200,
      scrollable: find.byType(Scrollable).last,
    );
    await tester.pumpAndSettle();
    await tap(tester, 'privacy');

    expect(opened, [Uri.parse('https://site.example/privacy')]);
  });

  testWidgets("opens the website's help from the profile", (tester) async {
    await open(tester);
    await signIn(tester);
    await tap(tester, 'menu');
    await tap(tester, 'profile');
    await tester.scrollUntilVisible(
      find.byKey(const Key('help')),
      200,
      scrollable: find.byType(Scrollable).last,
    );
    await tester.pumpAndSettle();
    await tap(tester, 'help');

    expect(opened, [Uri.parse('https://site.example/support')]);
  });

  testWidgets("opens the website's help from the drawer", (tester) async {
    await open(tester);
    await signIn(tester);
    await tap(tester, 'menu');
    await tap(tester, 'drawer-help');

    expect(opened, [Uri.parse('https://site.example/support')]);
  });

  group('managing the account', () {
    Future<void> reach(WidgetTester tester, String key) async {
      await tester.scrollUntilVisible(
        find.byKey(Key(key)),
        100,
        scrollable: find.byType(Scrollable).first,
      );
      await tester.pumpAndSettle();
    }

    Future<void> openManage(WidgetTester tester) async {
      await open(tester);
      await signIn(tester);
      await tap(tester, 'menu');
      await tap(tester, 'profile');
      await tap(tester, 'manage-account');
    }

    Future<void> fill(WidgetTester tester, String key, String value) async {
      await reach(tester, key);
      await tester.enterText(find.byKey(Key(key)), value);
    }

    Future<void> save(WidgetTester tester, String next) async {
      await fill(tester, 'new-password', next);
      await fill(tester, 'confirm-password', next);
      await reach(tester, 'save-password');
      await tap(tester, 'save-password');
    }

    testWidgets('changes the password only with the current one', (
      tester,
    ) async {
      await openManage(tester);
      await fill(tester, 'current-password', 'wrong');
      await save(tester, 'new-password');
      expect(server.password, 'right');
      expect(find.byKey(const Key('account-failed')), findsOneWidget);

      await fill(tester, 'current-password', 'right');
      await save(tester, 'new-password');
      expect(server.password, 'new-password');
      expect(find.byKey(const Key('account-failed')), findsNothing);
    });

    testWidgets('creates a password for a Google account', (tester) async {
      server.password = null;
      await openManage(tester);
      expect(find.byKey(const Key('current-password')), findsNothing);

      await save(tester, 'new-password');
      expect(server.password, 'new-password');
      await reach(tester, 'current-password');
    });

    testWidgets('archives and signs out', (tester) async {
      await openManage(tester);
      await reach(tester, 'archive');
      await tap(tester, 'archive');
      await tap(tester, 'confirm-close');

      expect(signedOut(), findsOneWidget);
      expect(find.byKey(const Key('account-archived')), findsOneWidget);
    });

    testWidgets('deletes only with the password', (tester) async {
      await openManage(tester);
      await reach(tester, 'delete');
      await tap(tester, 'delete');
      await tap(tester, 'confirm-close');
      expect(server.alive, isTrue);

      await tester.enterText(find.byKey(const Key('delete-password')), 'right');
      await tap(tester, 'confirm-close');
      expect(signedOut(), findsOneWidget);
      expect(find.byKey(const Key('account-deleted')), findsOneWidget);
    });

    testWidgets('offers an administrator no delete', (tester) async {
      server.role = 'admin';
      await openManage(tester);
      await reach(tester, 'archive');

      expect(find.byKey(const Key('delete')), findsNothing);
    });
  });

  testWidgets('keeps the language and says so when the save fails', (
    tester,
  ) async {
    await open(tester);
    await signIn(tester);
    await tap(tester, 'menu');
    await tap(tester, 'settings');
    for (final fail in [
      () => server.languageFails = true,
      () => server.online = false,
    ]) {
      fail();
      await tap(tester, 'language-vi');
      await tester.scrollUntilVisible(
        find.byKey(const Key('language-failed')),
        100,
        scrollable: find.byType(Scrollable).last,
      );

      expect(find.byKey(const Key('language-failed')), findsOneWidget);
      expect(locale(tester), 'en');
    }

    server.online = true;
    server.languageFails = false;
    await tap(tester, 'language-vi');
    expect(find.byKey(const Key('language-failed')), findsNothing);
    expect(locale(tester), 'vi');
  });

  testWidgets('keeps a saved language that the phone cannot store', (
    tester,
  ) async {
    await open(tester);
    await signIn(tester);
    await tap(tester, 'menu');
    await tap(tester, 'settings');
    // Every write throws from here on.
    FlutterSecureStorage.setMockInitialValues(Map.unmodifiable({}));
    await tap(tester, 'language-vi');

    expect(locale(tester), 'vi');
    expect(find.byKey(const Key('language-failed')), findsNothing);
    // The choices work again.
    await tap(tester, 'language-en');
    expect(server.language, 'en');
  });

  testWidgets('asks to sign in when the session ended before the save', (
    tester,
  ) async {
    await open(tester);
    await signIn(tester);
    await tap(tester, 'menu');
    await tap(tester, 'settings');
    server.alive = false;
    await tap(tester, 'language-vi');

    expect(signedOut(), findsOneWidget);
    expect(locale(tester), 'en');
    expect(tester.takeException(), isNull);
  });

  testWidgets('ignores a session read that a language save overtook', (
    tester,
  ) async {
    server.language = 'en';
    await open(tester);
    await signIn(tester);
    await tap(tester, 'menu');
    await tap(tester, 'settings');
    server.heldSession = Completer<void>();
    for (final state in [
      AppLifecycleState.inactive,
      AppLifecycleState.resumed,
    ]) {
      tester.binding.handleAppLifecycleStateChanged(state);
    }
    await tap(tester, 'language-vi');
    server.heldSession!.complete();
    await tester.pumpAndSettle();

    expect(locale(tester), 'vi');
    expect(await const FlutterSecureStorage().read(key: 'language'), 'vi');
  });

  testWidgets("ignores an ended session's language save that answers late", (
    tester,
  ) async {
    server.language = 'en';
    await open(tester);
    await signIn(tester);
    await tap(tester, 'menu');
    await tap(tester, 'settings');
    final held = server.heldLanguage = Completer();
    await tester.tap(find.byKey(const Key('language-vi')));
    await tester.pump();
    server.alive = false;
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    await tester.pumpAndSettle();
    // Signing in as another account, which keeps English.
    server.userId = 'user-2';
    server.language = 'en';
    await signIn(tester);
    held.complete();
    await tester.pumpAndSettle();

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
    group('offline in $language', () {
      setUp(() => server.language = language);
      final text = lookupAppLocalizations(Locale(language));
      final savedCopy = find.byKey(const Key('saved-copy'));

      /// Reads the logbook on the 30th, then opens it two days later.
      Future<void> syncThenOpenOffline(WidgetTester tester) async {
        server.rolls = [
          roll('LOADED', {'status': 'loaded', 'loading': loading('Mamiya 7')}),
          roll('AAAAA1'),
        ];
        await open(tester);
        await signIn(tester);
        expect(savedCopy, findsNothing);

        server.online = false;
        time = DateTime(2026, 7, 2, 9);
        await open(tester);
      }

      testWidgets('opens the saved logbook and says when it was read', (
        tester,
      ) async {
        await syncThenOpenOffline(tester);
        final read = formatDate('2026-06-30', language);

        expect(signedIn(), findsOneWidget);
        expect(find.byKey(const Key('home-roll-id-LOADED')), findsOneWidget);
        expect(shows(savedCopy, read), findsOneWidget);

        await tap(tester, 'nav-rolls');
        expect(shows(savedCopy, read), findsOneWidget);
        await search(tester, 'aaaaa1');
        expect(row('AAAAA1'), findsOneWidget);

        await tester.tap(row('AAAAA1'));
        await tester.pumpAndSettle();
        expect(find.byKey(const Key('field-filmStock')), findsOneWidget);
        expect(shows(savedCopy, read), findsOneWidget);

        // Back online, the rolls are the server's.
        server.online = true;
        await pull(tester, 'roll-details');
        expect(savedCopy, findsNothing);
      });

      testWidgets('keeps the cameras too', (tester) async {
        await syncThenOpenOffline(tester);
        final copy = jsonDecode(store.content!) as Map;
        expect(
          (copy['collections']['cameras']['items'] as List).map(
            (camera) => camera['id'],
          ),
          ['camera-1'],
        );
      });

      final missing = find.byKey(const Key('missing-choices'));

      Future<void> back(WidgetTester tester) async {
        await tester.tap(find.byType(BackButton));
        await tester.pumpAndSettle();
      }

      /// The form of one action on a roll, from the rolls' [tab].
      Future<void> openForm(
        WidgetTester tester,
        String tab,
        String shortId,
        String action,
      ) async {
        await tap(tester, 'nav-rolls');
        await tester.ensureVisible(find.byKey(Key('tab-$tab')));
        await tap(tester, 'tab-$tab');
        await tester.tap(row(shortId));
        await tester.pumpAndSettle();
        await tester.ensureVisible(find.byKey(Key('action-$action')));
        await tap(tester, 'action-$action');
      }

      testWidgets('reads every list at once, and shows gear, stocks and form '
          'choices offline', (tester) async {
        tester.view.physicalSize = const Size(800, 1600);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.reset);
        server.cameras.add(
          camera('camera-2', 'Nikon', {'lensType': 'interchangeable'}),
        );
        server.lenses = [lens('fifty')];
        server.scanners = [
          {'id': 'scanner-1', 'name': 'Noritsu', 'status': 'active'},
        ];
        await syncThenOpenOffline(tester);
        final read = formatDate('2026-06-30', language);
        expect(missing, findsNothing);

        await tap(tester, 'menu');
        await tap(tester, 'nav-gear');
        expect(shows(savedCopy, read), findsOneWidget);
        await tap(tester, 'camera-camera-1');
        expect(shows(savedCopy, read), findsOneWidget);
        await back(tester);
        await tap(tester, 'gear-tab-lenses');
        expect(find.byKey(const Key('lens-fifty')), findsOneWidget);
        await back(tester);

        await tap(tester, 'menu');
        await tap(tester, 'nav-stocks');
        expect(shows(savedCopy, read), findsOneWidget);
        await tap(tester, 'stock-stock-portra');
        expect(find.byKey(const Key('stock-details')), findsOneWidget);
        expect(shows(savedCopy, read), findsOneWidget);
        await back(tester);
        await back(tester);

        await openForm(tester, 'inStock', 'AAAAA1', 'load');
        expect(shows(savedCopy, read), findsOneWidget);
        await tap(tester, 'camera-camera-2');
        expect(find.byKey(const Key('lens-fifty')), findsOneWidget);
        await back(tester);
        await back(tester);

        await tap(tester, 'add-rolls');
        expect(shows(savedCopy, read), findsOneWidget);
        await tester.enterText(find.byKey(const Key('stock')), 'Portra');
        await tester.pumpAndSettle();
        expect(find.text('Kodak Portra 400'), findsOneWidget);
        await back(tester);

        server.online = true;
        server.rolls = [
          roll('DEVEL1', {'status': 'developed'}),
        ];
        await open(tester);
        server.online = false;
        await openForm(tester, 'developed', 'DEVEL1', 'addScan');
        await tap(tester, 'scannedBy');
        await tester.tap(find.byKey(const Key('by-lab')).last);
        await tester.pumpAndSettle();
        await tap(tester, 'labId');
        expect(find.byKey(const Key('lab-lab-1')), findsWidgets);
        await tester.tap(find.byKey(const Key('lab-lab-1')).last);
        await tester.pumpAndSettle();
        await tap(tester, 'method');
        await tester.tap(find.byKey(const Key('method-scanner')).last);
        await tester.pumpAndSettle();
        await tap(tester, 'scannerId');
        expect(find.byKey(const Key('scanner-scanner-1')), findsWidgets);
      });

      testWidgets('says which lists were never read, and that they need a '
          'connection', (tester) async {
        server.cameras.add(
          camera('camera-2', 'Nikon', {'lensType': 'interchangeable'}),
        );
        server.lensesFail = true;
        server.stocksFail = true;
        server.labsFail = true;
        server.otherStocks = {};
        await syncThenOpenOffline(tester);

        final collections =
            (jsonDecode(store.content!) as Map)['collections'] as Map;
        expect(collections.keys, containsAll(['rolls', 'cameras', 'scanners']));
        expect(
          collections.keys,
          isNot(contains(anyOf('lenses', 'stocks', 'labs'))),
        );
        expect(missing, findsOneWidget);

        await tap(tester, 'menu');
        await tap(tester, 'nav-stocks');
        expect(find.byKey(const Key('stocks-retry')), findsOneWidget);
        await back(tester);
        await tap(tester, 'menu');
        await tap(tester, 'nav-gear');
        await tap(tester, 'gear-tab-lenses');
        expect(find.byKey(const Key('lenses-retry')), findsOneWidget);
        await back(tester);

        await openForm(tester, 'inStock', 'AAAAA1', 'load');
        await tap(tester, 'camera-camera-2');
        expect(find.byKey(const Key('retry')), findsWidgets);
        await back(tester);
        await back(tester);

        await tap(tester, 'add-rolls');
        expect(find.byKey(const Key('retry')), findsWidgets);
      });

      testWidgets('says that a stock that is not in the copy needs a '
          'connection', (tester) async {
        server.rolls = [
          roll('AAAAA1', {'filmStockId': 'stock-gone'}),
        ];
        await open(tester);
        await signIn(tester);
        server.online = false;
        await open(tester);
        await tap(tester, 'nav-rolls');
        await tester.tap(row('AAAAA1'));
        await tester.pumpAndSettle();
        await tap(tester, 'field-filmStock');

        expect(find.byKey(const Key('stock-failed')), findsOneWidget);
        expect(find.text(text.connectionNeeded), findsOneWidget);
      });

      testWidgets('says that sign-in, the account and the language need a '
          'connection', (tester) async {
        // The screen before sign-in follows the phone, or the saved language.
        FlutterSecureStorage.setMockInitialValues({'language': language});
        server.online = false;
        await open(tester);
        await signIn(tester);
        expect(find.text(text.signInNeedsConnection), findsOneWidget);

        server.online = true;
        await signIn(tester);
        server.online = false;
        await tap(tester, 'menu');
        await tap(tester, 'profile');
        await tap(tester, 'manage-account');
        expect(find.text(text.passwordLoadFailed), findsOneWidget);
        await tester.ensureVisible(find.byKey(const Key('archive')));
        await tap(tester, 'archive');
        await tap(tester, 'confirm-close');
        expect(find.text(text.accountNeedsConnection), findsOneWidget);
      });

      testWidgets('says that a connection is needed on a phone that never '
          'read the logbook', (tester) async {
        server.rollsFail = true;
        await open(tester);
        await signIn(tester);
        expect(find.text(text.needsConnection), findsOneWidget);

        server.online = false;
        await open(tester);

        expect(signedIn(), findsNothing);
        expect(find.text(text.needsConnection), findsOneWidget);
        expect(find.byKey(const Key('home-empty')), findsNothing);
      });
    });
  }

  testWidgets('opens the saved logbook when the session check fails', (
    tester,
  ) async {
    await open(tester);
    await signIn(tester);
    server.sessionFails = true;
    await open(tester);

    expect(signedIn(), findsOneWidget);
  });

  testWidgets('locks the saved logbook when the session has ended', (
    tester,
  ) async {
    server.rolls = [roll('AAAAA1')];
    await open(tester);
    await signIn(tester);
    server.alive = false;
    await open(tester);
    expect(signedOut(), findsOneWidget);

    server.online = false;
    await open(tester);
    expect(signedOut(), findsOneWidget);

    // The same account gets it back by signing in.
    server.online = true;
    server.rollsFail = true;
    await signIn(tester);
    await tap(tester, 'nav-rolls');
    expect(row('AAAAA1'), findsOneWidget);
    expect(find.byKey(const Key('saved-copy')), findsOneWidget);
  });

  testWidgets("never shows another account's copy", (tester) async {
    server.rolls = [roll('AAAAA1')];
    await open(tester);
    await signIn(tester);
    server.alive = false;
    await open(tester);

    server.userId = 'user-2';
    server.rollsFail = true;
    await signIn(tester);
    await tap(tester, 'nav-rolls');
    expect(row('AAAAA1'), findsNothing);
    expect(find.byKey(const Key('rolls-failed')), findsOneWidget);

    server.online = false;
    await open(tester);
    expect(signedIn(), findsNothing);
  });

  testWidgets('keeps the last copy of a list whose read fails', (tester) async {
    server.rolls = [roll('AAAAA1')];
    await open(tester);
    await signIn(tester);
    server.rollsFail = true;
    server.cameras = [];
    await open(tester);

    expect(find.byKey(const Key('home-roll-id-AAAAA1')), findsNothing);
    expect(find.byKey(const Key('saved-copy')), findsOneWidget);
    // The cameras were read, so theirs is replaced.
    expect(find.byKey(const Key('no-camera')), findsOneWidget);
    await tap(tester, 'nav-rolls');
    expect(row('AAAAA1'), findsOneWidget);
  });

  testWidgets('says that saved cameras are a saved copy', (tester) async {
    await open(tester);
    await signIn(tester);
    server.camerasFail = true;
    time = DateTime(2026, 7, 2, 9);
    await open(tester);

    final notice = find.byKey(const Key('saved-copy'));
    expect(shows(notice, formatDate('2026-06-30', 'en')), findsOneWidget);
    server.camerasFail = false;
    await pull(tester, 'home');
    expect(notice, findsNothing);
  });

  Future<void> comeBackOnline(WidgetTester tester) async {
    server.online = true;
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    await tester.pumpAndSettle();
  }

  testWidgets('reads the gear shown again on return', (tester) async {
    await open(tester);
    await signIn(tester);
    server.online = false;
    await tap(tester, 'menu');
    await tap(tester, 'nav-gear');
    await tap(tester, 'gear-tab-lenses');

    server.lenses = [lens('fifty')];
    await comeBackOnline(tester);

    expect(find.byKey(const Key('lens-fifty')), findsOneWidget);
    expect(find.byKey(const Key('saved-copy')), findsNothing);
  });

  testWidgets('reads the film stocks shown again on return', (tester) async {
    await open(tester);
    await signIn(tester);
    server.online = false;
    await tap(tester, 'menu');
    await tap(tester, 'nav-stocks');

    server.stocks = [stock('stock-gold', 'Gold 200')];
    await comeBackOnline(tester);

    expect(find.byKey(const Key('stock-stock-gold')), findsOneWidget);
    expect(find.byKey(const Key('saved-copy')), findsNothing);
  });

  testWidgets('drops a read that a later one overtook', (tester) async {
    await open(tester);
    await signIn(tester);
    final held = server.heldCameras = Completer();
    await pull(tester, 'home');
    server.heldCameras = null;
    server.cameras = [];
    await pull(tester, 'home');
    held.complete();
    await tester.pumpAndSettle();

    server.online = false;
    await open(tester);
    expect(find.byKey(const Key('no-camera')), findsOneWidget);
  });

  testWidgets('shows the newest copy of a list, with its own time, after a '
      'failed read', (tester) async {
    await open(tester);
    await signIn(tester);
    Future<void> visit(String screen) async {
      await tap(tester, 'menu');
      await tap(tester, 'nav-$screen');
    }

    Future<void> back() async {
      await tester.tap(find.byType(BackButton));
      await tester.pumpAndSettle();
    }

    await visit('gear');
    await back();
    await visit('stocks');
    await back();
    // Home reads again what the gear and stocks screens hold.
    time = DateTime(2026, 7, 1, 9);
    server.cameras.add(camera('camera-new', 'Nikon'));
    server.stocks = [
      ...server.stocks,
      {...server.stocks.first, 'id': 'stock-new'},
    ];
    await pull(tester, 'home');

    server.online = false;
    time = DateTime(2026, 7, 2, 9);
    final notice = find.byKey(const Key('saved-copy'));
    final read = formatDate('2026-07-01', 'en');
    await visit('gear');
    expect(find.byKey(const Key('camera-camera-new')), findsOneWidget);
    expect(shows(notice, read), findsOneWidget);
    await back();
    await visit('stocks');
    expect(find.byKey(const Key('stock-stock-new')), findsOneWidget);
    expect(shows(notice, read), findsOneWidget);
  });

  for (final status in [502, 503, 504]) {
    testWidgets(
      'says that there is no connection when sign-in meets a $status',
      (tester) async {
        server.signInStatus = status;
        await open(tester);
        await signIn(tester);

        expect(find.byKey(const Key('failure-noConnection')), findsOneWidget);
      },
    );
  }

  testWidgets('reads an unreadable copy again from the server', (tester) async {
    await open(tester);
    await signIn(tester);
    store.content = jsonEncode({
      'accountId': 'user-1',
      'collections': {
        'rolls': {'readAt': 'never', 'items': 'broken'},
      },
    });
    server.rolls = [roll('AAAAA1')];
    await open(tester);
    await tap(tester, 'nav-rolls');
    expect(row('AAAAA1'), findsOneWidget);

    server.online = false;
    await open(tester);
    await tap(tester, 'nav-rolls');
    expect(row('AAAAA1'), findsOneWidget);
  });

  group('removes the copy and the saved user', () {
    Future<void> expectNothingKept() async {
      expect(store.content, isNull);
      expect(await const FlutterSecureStorage().read(key: 'user'), isNull);
    }

    Future<void> openSynced(WidgetTester tester) async {
      server.rolls = [roll('AAAAA1')];
      await open(tester);
      await signIn(tester);
      expect(store.content, contains('AAAAA1'));
      expect(
        await const FlutterSecureStorage().read(key: 'user'),
        contains('user-1'),
      );
    }

    testWidgets('on sign-out, offline too', (tester) async {
      await openSynced(tester);
      server.online = false;
      await signOut(tester);

      await expectNothingKept();
    });

    testWidgets('before the server answers the sign-out', (tester) async {
      await openSynced(tester);
      final held = server.heldSignOut = Completer();
      await signOut(tester);

      final sent = server.requests.lastWhere(
        (request) => request.url.path == '/api/auth/sign-out',
      );
      expect(sent.headers['cookie'], _cookie);
      expect(signedOut(), findsOneWidget);
      await expectNothingKept();
      expect(await const FlutterSecureStorage().read(key: 'cookies'), isNull);

      // The late answer must not take the next session's cookies.
      await signIn(tester);
      held.complete();
      await tester.pumpAndSettle();
      await open(tester);
      expect(signedIn(), findsOneWidget);
    });

    testWidgets('on sign-out during a read', (tester) async {
      await openSynced(tester);
      server.heldCameras = Completer();
      await pull(tester, 'home');
      await signOut(tester);
      // The server still answers the read that was on its way.
      server.heldCameras!.complete();
      await tester.pumpAndSettle();

      expect(signedOut(), findsOneWidget);
      await expectNothingKept();
    });

    testWidgets('at a later start when it could not at once', (tester) async {
      await openSynced(tester);
      store.clearFails = true;
      await signOut(tester);
      expect(store.content, isNotNull);

      store.clearFails = false;
      await open(tester);

      await expectNothingKept();
    });

    for (final action in ['archive', 'delete']) {
      testWidgets('on $action', (tester) async {
        await openSynced(tester);
        await tap(tester, 'menu');
        await tap(tester, 'profile');
        await tap(tester, 'manage-account');
        await tester.scrollUntilVisible(
          find.byKey(Key(action)),
          100,
          scrollable: find.byType(Scrollable).first,
        );
        await tester.pumpAndSettle();
        await tap(tester, action);
        if (action == 'delete') {
          await tester.enterText(
            find.byKey(const Key('delete-password')),
            'right',
          );
        }
        await tap(tester, 'confirm-close');

        expect(signedOut(), findsOneWidget);
        await expectNothingKept();
      });
    }
  });

  for (final language in ['en', 'vi']) {
    group('unloading offline in $language', () {
      setUp(() {
        server.language = language;
        server.rolls = [
          roll('AAAAA1', {'status': 'loaded', 'loading': loading('Mamiya 7')}),
          roll('BBBBB1', {
            'status': 'loaded',
            'loading': {...loading('Leica'), 'cameraId': 'camera-2'},
          }),
        ];
        server.cameras = [
          camera('camera-1', 'Mamiya 7', {'loaded': true}),
        ];
      });
      final text = lookupAppLocalizations(Locale(language));

      Finder byKey(String key) => find.byKey(Key(key));
      final pendingCount = find.byKey(const Key('pending-count'));

      Future<void> openRolls(WidgetTester tester) async {
        tester.view.physicalSize = const Size(800, 2400);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.reset);
        await open(tester);
        if (signedOut().evaluate().isNotEmpty) await signIn(tester);
        await tap(tester, 'nav-rolls');
        await tester.ensureVisible(byKey('tab-all'));
        await tap(tester, 'tab-all');
      }

      /// Fills the Unload form of a roll, from the list, and saves.
      Future<void> unload(
        WidgetTester tester, [
        String shortId = 'AAAAA1',
      ]) async {
        await tap(tester, 'roll-id-$shortId');
        await tap(tester, 'action-unload');
        await tester.enterText(byKey('exposedFrames'), '10');
        await tap(tester, 'save');
      }

      Future<void> back(WidgetTester tester) async {
        await tester.tap(find.byType(BackButton));
        await tester.pumpAndSettle();
      }

      Future<void> resume(WidgetTester tester, {bool settle = true}) async {
        for (final state in [
          AppLifecycleState.inactive,
          AppLifecycleState.resumed,
        ]) {
          tester.binding.handleAppLifecycleStateChanged(state);
        }
        // A spinner on screen never settles.
        await (settle ? tester.pumpAndSettle() : tester.pump());
      }

      String status(String id) =>
          server.rolls.firstWhere((roll) => roll['id'] == id)['status']!
              as String;

      testWidgets('keeps the entries and sends nothing when the phone cannot '
          'save', (tester) async {
        await openRolls(tester);
        store.writeFails = true;
        await unload(tester);

        expect(byKey('failure-notSaved'), findsOneWidget);
        expect(
          tester
              .widget<EditableText>(
                find.descendant(
                  of: byKey('exposedFrames'),
                  matching: find.byType(EditableText),
                ),
              )
              .controller
              .text,
          '10',
        );
        expect(server.actions, isEmpty);

        store.writeFails = false;
        await tap(tester, 'save');
        expect(server.actions, hasLength(1));
        expect(status('id-AAAAA1'), 'exposed');
        expect(pendingCount, findsNothing);
      });

      testWidgets('sends nothing that is not stored yet', (tester) async {
        await openRolls(tester);
        // A sync is on its way, waiting for the rolls.
        final rolls = server.held = Completer();
        await resume(tester);
        await tap(tester, 'roll-id-AAAAA1');
        await tap(tester, 'action-unload');
        await tester.enterText(byKey('exposedFrames'), '10');
        final write = store.heldWrite = Completer();
        store.failNextWrite = true;
        await tester.tap(byKey('save'));
        await tester.pump();
        rolls.complete();
        await tester.pump();
        await tester.pump();
        write.complete();
        await tester.pumpAndSettle();

        expect(byKey('failure-notSaved'), findsOneWidget);
        expect(server.actions, isEmpty);
      });

      testWidgets('saves it on the phone with no connection, and sends it '
          'later', (tester) async {
        await openRolls(tester);
        server.online = false;
        await unload(tester);

        expect(server.actions, isEmpty);
        expect(byKey('saved-copy'), findsWidgets);
        expect(byKey('action-unload'), findsNothing);
        expect(byKey('pending-roll'), findsOneWidget);
        expect(shows(pendingCount, '1'), findsOneWidget);
        await back(tester);
        expect(count(tester, 'exposed'), '1');
        expect(count(tester, 'loaded'), '1');
        // The copy itself stays as the server sent it.
        expect(
          ((jsonDecode(store.content!) as Map)['collections']['rolls']['items']
                  as List)
              .first['status'],
          'loaded',
        );
        await tap(tester, 'menu');
        await tap(tester, 'nav-gear');
        expect(find.text(text.loadedBadge), findsNothing);
        await back(tester);

        // Closed and opened again, still with no connection.
        await openRolls(tester);
        expect(shows(pendingCount, '1'), findsOneWidget);
        expect(count(tester, 'exposed'), '1');
        expect(
          server.requests.where((sent) => sent.url.path.endsWith('/actions')),
          isEmpty,
        );

        server.online = true;
        await resume(tester);
        expect(server.actions.single['expectedVersion'], 1);
        expect(server.actions.single['exposedFrames'], 10);
        expect(status('id-AAAAA1'), 'exposed');
        expect(pendingCount, findsNothing);
        expect(byKey('pending-roll'), findsNothing);
      });

      testWidgets('shows a camera free once its unload is sent', (
        tester,
      ) async {
        await openRolls(tester);
        server.online = false;
        await unload(tester);
        await back(tester);

        // The camera read still says loaded: it answers before the change is
        // sent, or is the copy from before.
        server.online = true;
        await tap(tester, 'send-now');
        expect(pendingCount, findsNothing);
        server.online = false;
        await tap(tester, 'menu');
        await tap(tester, 'nav-gear');
        expect(find.byKey(const Key('camera-camera-1')), findsOneWidget);
        expect(find.text(text.loadedBadge), findsNothing);
      });

      testWidgets('sends on Send now, oldest first', (tester) async {
        await openRolls(tester);
        server.online = false;
        await unload(tester);
        await back(tester);
        await unload(tester, 'BBBBB1');
        await back(tester);
        expect(shows(pendingCount, '2'), findsOneWidget);

        server.online = true;
        await tap(tester, 'send-now');
        expect(
          [
            for (final request in server.requests)
              if (request.url.path.endsWith('/actions'))
                request.url.pathSegments[2],
          ],
          ['id-AAAAA1', 'id-BBBBB1'],
        );
        expect(pendingCount, findsNothing);
      });

      testWidgets('retries a lost request with the same entries after reading '
          'the roll', (tester) async {
        await openRolls(tester);
        server.loseNext = true;
        await unload(tester);
        expect(find.text(text.savedOnPhone), findsOneWidget);
        await back(tester);

        await pull(tester, 'rolls-all');
        expect(server.actions, hasLength(2));
        expect(server.actions.last, server.actions.first);
        expect(status('id-AAAAA1'), 'exposed');
        expect(pendingCount, findsNothing);
      });

      testWidgets(
        'checks an attempted unload before projecting it after restart',
        (tester) async {
          await openRolls(tester);
          server.loseNext = true;
          await unload(tester);
          expect(server.actions, hasLength(1));
          server.online = false;
          await openRolls(tester);
          expect(count(tester, 'loaded'), '2');
          expect(count(tester, 'exposed'), '0');
          expect(server.actions, hasLength(1));
          server.online = true;
          await pull(tester, 'rolls-all');
          expect(server.actions, hasLength(2));
          expect(status('id-AAAAA1'), 'exposed');
        },
      );

      testWidgets('refreshes all collections after a recording', (
        tester,
      ) async {
        await openRolls(tester);
        server.requests.clear();
        await unload(tester);
        expect(
          server.requests
              .where((request) => request.method == 'GET')
              .map((request) => request.url.path),
          containsAll([
            '/api/film-rolls',
            '/api/gear/cameras',
            '/api/gear/lenses',
            '/api/film-stocks',
            '/api/labs',
            '/api/scanners',
          ]),
        );
      });

      testWidgets('never sends again what may be recorded', (tester) async {
        await openRolls(tester);
        server.loseNextAnswer = true;
        await unload(tester);
        await back(tester);

        // The read fails: it waits for the next sync.
        server.rollsFail = true;
        await pull(tester, 'rolls-all');
        expect(server.actions, hasLength(1));
        server.rollsFail = false;
        await pull(tester, 'rolls-all');
        await openRolls(tester);
        await pull(tester, 'rolls-all');

        expect(server.actions, hasLength(1));
        expect(byKey('attention-roll'), findsOneWidget);
        expect(store.content, contains('"problem":"unconfirmed"'));
      });

      testWidgets('does not load a camera before its unload is sent', (
        tester,
      ) async {
        server.rolls = [...server.rolls, roll('CCCCC1')];
        await openRolls(tester);
        server.online = false;
        await unload(tester);
        await back(tester);

        // The unload gets no answer this time, the load would.
        server.online = true;
        server.loseNext = true;
        await tap(tester, 'roll-id-CCCCC1');
        await tap(tester, 'action-load');
        await tap(tester, 'camera-camera-1');
        await tap(tester, 'save');

        expect(find.text(text.savedOnPhone), findsOneWidget);
        expect(server.actions.single['action'], 'unload');
        await back(tester);
        await tap(tester, 'send-now');
        expect(
          [for (final body in server.actions) body['action']],
          ['unload', 'unload', 'load'],
        );
      });

      testWidgets('does not announce as saved what became uncertain while the '
          'form was open', (tester) async {
        await openRolls(tester);
        await tap(tester, 'roll-id-AAAAA1');
        await tap(tester, 'action-unload');
        await tester.enterText(byKey('exposedFrames'), '10');
        // No answer, and the web has edited the roll meanwhile.
        server.refusal = http.Response('', 502);
        final held = server.heldAction = Completer();
        await tester.tap(byKey('save'));
        await tester.pump();
        await tester.pump();
        await resume(tester, settle: false);
        server.rolls[0] = {...server.rolls[0], 'version': 2};
        held.complete();
        await tester.pumpAndSettle();

        expect(store.content, contains('"problem":"unconfirmed"'));
        expect(find.text(text.savedOnPhone), findsNothing);
        expect(find.text(text.rollUnloaded), findsNothing);
      });

      testWidgets('does not send again what it could not save as confirmed', (
        tester,
      ) async {
        await openRolls(tester);
        server.online = false;
        await unload(tester);
        await back(tester);
        await unload(tester, 'BBBBB1');
        await back(tester);

        server.online = true;
        final held = server.heldAction = Completer();
        await tester.tap(byKey('send-now'));
        await tester.pump();
        await tester.pump();
        store.writeFails = true;
        held.complete();
        await tester.pumpAndSettle();
        // Sending stops until the phone can be written again.
        expect(server.actions, hasLength(1));

        store.writeFails = false;
        // Closed before the confirmation was saved.
        await openRolls(tester);
        expect(server.actions, hasLength(2));
        expect(status('id-BBBBB1'), 'exposed');
        // The first may be recorded: it waits for the photographer.
        expect(byKey('attention-roll'), findsOneWidget);
      });

      testWidgets('runs one sync at a time, with what is recorded meanwhile', (
        tester,
      ) async {
        await openRolls(tester);
        server.online = false;
        await unload(tester);
        await back(tester);

        server.online = true;
        final held = server.heldAction = Completer();
        await tap(tester, 'send-now');
        // Another trigger and another change while the first is on its way.
        for (final state in [
          AppLifecycleState.inactive,
          AppLifecycleState.resumed,
        ]) {
          tester.binding.handleAppLifecycleStateChanged(state);
        }
        await tap(tester, 'roll-id-BBBBB1');
        await tap(tester, 'action-unload');
        await tester.tap(byKey('save'));
        await tester.pump();
        await tester.pump();
        expect(server.actions, hasLength(1));
        held.complete();
        await tester.pumpAndSettle();

        expect(server.actions, hasLength(2));
        expect(status('id-BBBBB1'), 'exposed');
        expect(pendingCount, findsNothing);
      });

      testWidgets('stops when a refusal cannot be saved, and does not send it '
          'again after a restart', (tester) async {
        await openRolls(tester);
        server.online = false;
        await unload(tester);
        await back(tester);
        await unload(tester, 'BBBBB1');
        await back(tester);

        server.online = true;
        server.refusal = http.Response('{"code":"INVALID_STATUS"}', 409);
        final held = server.heldAction = Completer();
        await tester.tap(byKey('send-now'));
        await tester.pump();
        await tester.pump();
        store.failNextWrite = true;
        held.complete();
        await tester.pumpAndSettle();
        expect(server.actions, hasLength(1));

        await openRolls(tester);
        // Only the other roll's change is sent.
        expect(server.actions, hasLength(2));
        expect(status('id-AAAAA1'), 'loaded');
        expect(status('id-BBBBB1'), 'exposed');
      });

      testWidgets('ignores what the server answers after sign-out', (
        tester,
      ) async {
        await openRolls(tester);
        server.online = false;
        await unload(tester);
        await back(tester);
        await unload(tester, 'BBBBB1');
        await back(tester);

        server.online = true;
        final held = server.heldAction = Completer();
        await tester.tap(byKey('send-now'));
        await tester.pump();
        await tester.pump();
        await tap(tester, 'menu');
        await tap(tester, 'settings');
        await tester.scrollUntilVisible(
          byKey('sign-out'),
          100,
          scrollable: find.byType(Scrollable).last,
        );
        await tap(tester, 'sign-out');
        await tap(tester, 'confirm-sign-out');
        server.userId = 'user-2';
        await signIn(tester);
        held.complete();
        await tester.pumpAndSettle();

        // The second change of the first account is never sent.
        expect(server.actions, hasLength(1));
        expect(pendingCount, findsNothing);
        expect(store.content, isNot(contains('"rollId"')));
      });

      /// The server ends the session, as seen on the return to the app.
      Future<void> endSession(WidgetTester tester) async {
        server.online = true;
        server.alive = false;
        await resume(tester);
        expect(signedOut(), findsOneWidget);
      }

      /// An unload still unsent when the session of its account ended.
      Future<void> unsentAtSessionEnd(WidgetTester tester) async {
        await openRolls(tester);
        server.online = false;
        await unload(tester);
        await back(tester);
        await endSession(tester);
      }

      testWidgets('keeps the changes of an ended session, and sends them after '
          'the same account signs in', (tester) async {
        await unsentAtSessionEnd(tester);
        expect(server.actions, isEmpty);
        await signIn(tester);

        expect(server.actions, hasLength(1));
        expect(status('id-AAAAA1'), 'exposed');
      });

      testWidgets("asks before discarding another account's changes, and opens "
          'nothing until then', (tester) async {
        await unsentAtSessionEnd(tester);
        final content = store.content;
        final before = server.requests.length;
        server.userId = 'user-2';
        await signIn(tester);

        List<String> paths() => [
          for (final request in server.requests.skip(before)) request.url.path,
        ];
        expect(byKey('discard-others'), findsOneWidget);
        expect(signedIn(), findsNothing);
        // Asked again after a restart.
        await open(tester);
        expect(byKey('discard-others'), findsOneWidget);
        // Without a connection, nothing opens either.
        server.online = false;
        await open(tester);
        expect(signedIn(), findsNothing);
        expect(
          paths().where((path) => !path.startsWith('/api/auth/')),
          isEmpty,
        );
        expect(store.content, content);

        server.online = true;
        await tap(tester, 'retry');
        await tap(tester, 'keep-others');
        expect(signedOut(), findsOneWidget);
        expect(paths(), contains('/api/auth/sign-out'));
        expect(store.content, content);

        server.userId = 'user-1';
        await signIn(tester);
        expect(server.actions, hasLength(1));
      });

      testWidgets('opens the new account once the changes are discarded', (
        tester,
      ) async {
        await unsentAtSessionEnd(tester);
        server.userId = 'user-2';
        await signIn(tester);

        store.writeFails = true;
        await tap(tester, 'discard-others');
        expect(byKey('discard-failed'), findsOneWidget);
        expect(signedIn(), findsNothing);
        expect(store.content, contains('"rollId"'));

        store.writeFails = false;
        await tap(tester, 'discard-others');
        expect(signedIn(), findsOneWidget);
        expect(pendingCount, findsNothing);
        expect(server.actions, isEmpty);
        expect(store.content, isNot(contains('"rollId"')));
      });

      testWidgets("asks before discarding another account's changes of an "
          'outdated file', (tester) async {
        await unsentAtSessionEnd(tester);
        final content = store.content = jsonEncode({
          ...jsonDecode(store.content!) as Map<String, dynamic>,
          'version': 0,
        });
        server.userId = 'user-2';
        await signIn(tester);

        expect(byKey('discard-others'), findsOneWidget);
        await tap(tester, 'keep-others');
        expect(store.content, content);

        await signIn(tester);
        await tap(tester, 'discard-others');
        expect(signedIn(), findsOneWidget);
        expect(store.content, isNot(contains('"rollId"')));
      });

      testWidgets('ignores what the server answers after the session ended', (
        tester,
      ) async {
        await openRolls(tester);
        server.online = false;
        await unload(tester);
        await back(tester);
        await unload(tester, 'BBBBB1');
        await back(tester);

        server.online = true;
        final held = server.heldAction = Completer();
        await tester.tap(byKey('send-now'));
        await tester.pump();
        await tester.pump();
        await endSession(tester);
        server.userId = 'user-2';
        await signIn(tester);
        held.complete();
        await tester.pumpAndSettle();

        // The second change of the first account is never sent.
        expect(server.actions, hasLength(1));
        expect(byKey('discard-others'), findsOneWidget);
        expect(store.content, contains('"rollId"'));
      });

      /// Archives the account, whose session ends before the server answers.
      Future<Completer<void>> archiveAnsweredLate(WidgetTester tester) async {
        final held = server.heldArchive = Completer();
        await tap(tester, 'menu');
        await tap(tester, 'profile');
        await tap(tester, 'manage-account');
        await tester.scrollUntilVisible(
          byKey('archive'),
          100,
          scrollable: find.byType(Scrollable).last,
        );
        await tap(tester, 'archive');
        await tester.tap(byKey('confirm-close'));
        await tester.pump();
        server.alive = false;
        await resume(tester, settle: false);
        await tester.pump(const Duration(seconds: 1));
        return held;
      }

      Future<String?> savedUser() =>
          const FlutterSecureStorage().read(key: 'user');

      testWidgets("keeps the next account when an ended session's archive "
          'answers late', (tester) async {
        await openRolls(tester);
        final held = await archiveAnsweredLate(tester);
        server.userId = 'user-2';
        await signIn(tester);
        held.complete();
        await tester.pumpAndSettle();

        expect(signedIn(), findsOneWidget);
        expect(store.content, contains('user-2'));
        expect(await savedUser(), contains('user-2'));
      });

      testWidgets("removes an archived account's changes when the answer comes "
          'after another signed in', (tester) async {
        await openRolls(tester);
        server.online = false;
        await unload(tester);
        await back(tester);
        server.online = true;
        final held = await archiveAnsweredLate(tester);
        server.userId = 'user-2';
        await signIn(tester);
        expect(byKey('discard-others'), findsOneWidget);
        final before = server.requests.length;
        held.complete();
        await tester.pumpAndSettle();

        // Nothing left to ask about, and the new session is not signed out.
        expect(signedIn(), findsOneWidget);
        expect(store.content, isNot(contains('"rollId"')));
        expect(await savedUser(), contains('user-2'));
        expect(
          server.requests.skip(before).map((request) => request.url.path),
          isNot(contains('/api/auth/sign-out')),
        );
      });

      testWidgets("removes an archived account's data when the answer comes "
          'after its session ended', (tester) async {
        await openRolls(tester);
        final held = await archiveAnsweredLate(tester);
        held.complete();
        await tester.pumpAndSettle();

        expect(byKey('account-archived'), findsOneWidget);
        expect(store.content, isNull);
        expect(await savedUser(), isNull);
      });

      testWidgets(
        "keeps the next account's changes when a late archive answers "
        'after its session ended too',
        (tester) async {
          await openRolls(tester);
          final held = await archiveAnsweredLate(tester);
          server.userId = 'user-2';
          await signIn(tester);
          await tap(tester, 'nav-rolls');
          await tester.ensureVisible(byKey('tab-all'));
          await tap(tester, 'tab-all');
          server.online = false;
          await unload(tester);
          await back(tester);
          await endSession(tester);
          final content = store.content;
          expect(content, contains('"rollId"'));
          held.complete();
          await tester.pumpAndSettle();

          expect(store.content, content);
        },
      );

      testWidgets('keeps a file that cannot be read and says so', (
        tester,
      ) async {
        await openRolls(tester);
        store.content = 'not json';
        await openRolls(tester);
        expect(byKey('pending-unreadable'), findsOneWidget);
        await unload(tester);
        expect(byKey('failure-notSaved'), findsOneWidget);
        expect(server.actions, isEmpty);
        expect(store.content, 'not json');
      });

      testWidgets(
        'preserves malformed pending entries without projecting them',
        (tester) async {
          await openRolls(tester);
          final kept = jsonDecode(store.content!) as Map<String, dynamic>;
          kept['pending'] = [
            {
              'id': 'bad',
              'rollId': 'id-AAAAA1',
              'attempted': false,
              'body': {
                'action': 'load',
                'expectedVersion': 1,
                'cameraId': 'camera-1',
              },
            },
          ];
          final content = store.content = jsonEncode(kept);
          await openRolls(tester);
          expect(byKey('pending-unreadable'), findsOneWidget);
          expect(server.actions, isEmpty);
          expect(store.content, content);
        },
      );

      testWidgets('warns before sign-out, which can be cancelled', (
        tester,
      ) async {
        await openRolls(tester);
        server.online = false;
        await unload(tester);
        await back(tester);
        await tap(tester, 'menu');
        await tap(tester, 'settings');
        await tester.scrollUntilVisible(
          byKey('sign-out'),
          100,
          scrollable: find.byType(Scrollable).last,
        );
        await tap(tester, 'sign-out');
        expect(find.text(text.unsentLost(1)), findsOneWidget);
        await tap(tester, 'cancel-sign-out');
        expect(store.content, contains('"rollId"'));

        await tap(tester, 'sign-out');
        await tap(tester, 'confirm-sign-out');
        expect(signedOut(), findsOneWidget);
        expect(store.content, isNull);
      });

      for (final action in ['archive', 'delete']) {
        testWidgets('warns before $action', (tester) async {
          await openRolls(tester);
          server.online = false;
          await unload(tester);
          await back(tester);
          await tap(tester, 'menu');
          await tap(tester, 'profile');
          await tap(tester, 'manage-account');
          await tester.scrollUntilVisible(
            byKey(action),
            100,
            scrollable: find.byType(Scrollable).last,
          );
          await tap(tester, action);
          expect(find.text(text.unsentLost(1)), findsOneWidget);
        });
      }

      /// The roll of the list, opened on its change that needs attention.
      Future<void> review(WidgetTester tester, [String shortId = 'AAAAA1']) =>
          tap(tester, 'roll-id-$shortId');

      /// The changes as the phone keeps them.
      List<dynamic> kept() =>
          (jsonDecode(store.content!) as Map)['pending'] as List;

      /// An unload that the server refused when it was sent later.
      Future<void> refusedUnload(WidgetTester tester) async {
        await openRolls(tester);
        server.online = false;
        await unload(tester);
        await back(tester);
        server.online = true;
        server.refusal = http.Response('{"code":"INVALID_STATUS"}', 409);
        await pull(tester, 'rolls-all');
      }

      /// Adds, to what the phone keeps, a later change of the first one's roll,
      /// as a chain of changes leaves it.
      void addLaterChange() {
        final content = jsonDecode(store.content!) as Map<String, dynamic>;
        final first = (content['pending'] as List).first as Map;
        (content['pending'] as List).add({
          'id': 'later',
          'rollId': first['rollId'],
          'body': {'action': 'returnToStock', 'expectedVersion': 2},
          'attempted': false,
        });
        store.content = jsonEncode(content);
      }

      /// Fills the Load form of a roll, from the list, and saves.
      Future<void> load(
        WidgetTester tester, [
        String shortId = 'CCCCC1',
        String cameraId = 'camera-3',
      ]) async {
        await tap(tester, 'roll-id-$shortId');
        await tap(tester, 'action-load');
        await tap(tester, 'camera-$cameraId');
        await tap(tester, 'save');
      }

      /// A roll in stock and a free camera beside the loaded ones.
      void addRollToLoad() {
        server.rolls = [...server.rolls, roll('CCCCC1')];
        server.cameras = [
          ...server.cameras,
          camera('camera-3', 'Free', {
            'lensType': 'interchangeable',
            'mountId': 'mount-m',
          }),
        ];
        server.lenses = [lens('plain')];
      }

      List<Object?> sentActions() => [
        for (final body in server.actions)
          (body['action'], body['expectedVersion']),
      ];

      /// The problem of each kept change.
      List<Object?> problems() => [
        for (final change in kept()) (change as Map)['problem'],
      ];

      testWidgets('loads with no connection, takes the camera, and sends it '
          'after a restart', (tester) async {
        addRollToLoad();
        await openRolls(tester);
        server.online = false;
        await tap(tester, 'roll-id-CCCCC1');
        await tap(tester, 'action-load');
        await tap(tester, 'camera-camera-3');
        await tap(tester, 'lens-plain');
        await tap(tester, 'save');

        expect(find.text(text.savedOnPhone), findsOneWidget);
        expect(byKey('pending-roll'), findsOneWidget);
        expect(byKey('action-unload'), findsOneWidget);
        await back(tester);
        expect(count(tester, 'loaded'), '3');
        await tap(tester, 'nav-home');
        expect(byKey('home-roll-id-CCCCC1'), findsOneWidget);
        await tap(tester, 'menu');
        await tap(tester, 'nav-gear');
        expect(
          shows(byKey('camera-camera-3'), text.loadedBadge),
          findsOneWidget,
        );
        await back(tester);

        // Closed and opened again: the camera is not offered to another roll.
        server.rolls = [...server.rolls, roll('DDDDD1')];
        await openRolls(tester);
        expect(shows(pendingCount, '1'), findsOneWidget);

        server.online = true;
        await resume(tester);
        final sent = server.actions.single;
        expect(sent['sessionId'], matches(_uuid));
        expect(sent['cameraId'], 'camera-3');
        expect(sent['lensIds'], ['plain']);
        expect(status('id-CCCCC1'), 'loaded');
        expect(pendingCount, findsNothing);
      });

      testWidgets('offers no camera that a pending load took', (tester) async {
        addRollToLoad();
        server.rolls = [...server.rolls, roll('DDDDD1')];
        await openRolls(tester);
        server.online = false;
        await load(tester);
        await back(tester);

        await tap(tester, 'roll-id-DDDDD1');
        await tap(tester, 'action-load');
        expect(
          tester
              .widget<RadioListTile<String>>(byKey('camera-camera-3'))
              .enabled,
          isFalse,
        );
      });

      testWidgets('sends a load and the unload of the roll in order, each with '
          'the version returned before it', (tester) async {
        addRollToLoad();
        await openRolls(tester);
        server.online = false;
        await load(tester);
        await back(tester);
        await unload(tester, 'CCCCC1');
        await back(tester);

        server.online = true;
        await tap(tester, 'send-now');
        expect(sentActions(), [('load', 1), ('unload', 2)]);
        expect(status('id-CCCCC1'), 'exposed');
        expect(pendingCount, findsNothing);
      });

      testWidgets('loads a camera that a pending unload freed', (tester) async {
        addRollToLoad();
        await openRolls(tester);
        server.online = false;
        await unload(tester);
        await back(tester);
        await load(tester, 'CCCCC1', 'camera-1');
        await back(tester);

        server.online = true;
        await tap(tester, 'send-now');
        expect(sentActions(), [('unload', 1), ('load', 1)]);
        expect(pendingCount, findsNothing);
      });

      testWidgets('confirms a load whose answer was lost, after a restart, and '
          'sends it once', (tester) async {
        addRollToLoad();
        await openRolls(tester);
        server.loseNextAnswer = true;
        await load(tester);
        expect(find.text(text.savedOnPhone), findsOneWidget);
        await back(tester);
        server.online = false;
        await unload(tester, 'CCCCC1');
        await back(tester);

        server.online = true;
        await openRolls(tester);
        expect(sentActions(), [('load', 1), ('unload', 2)]);
        expect(status('id-CCCCC1'), 'exposed');
        expect(pendingCount, findsNothing);
        expect(byKey('attention-roll'), findsNothing);
      });

      testWidgets('retries a lost load with the same loading ID', (
        tester,
      ) async {
        addRollToLoad();
        await openRolls(tester);
        server.loseNext = true;
        await load(tester);
        await back(tester);
        await openRolls(tester);

        expect(server.actions, hasLength(2));
        expect(server.actions.last, server.actions.first);
        expect(status('id-CCCCC1'), 'loaded');
        expect(pendingCount, findsNothing);
      });

      for (final (name, edit)
          in <(String, Map<String, Object?> Function(Map<String, Object?>))>[
            ('another date', (loading) => {'loadedDate': '2026-01-01'}),
            ('another loading ID', (loading) => {'id': 'web'}),
            ('another lens', (loading) => {'lenses': <Object?>[]}),
          ]) {
        testWidgets('does not take a loading with $name for the one whose '
            'answer was lost', (tester) async {
          addRollToLoad();
          await openRolls(tester);
          server.loseNextAnswer = true;
          await tap(tester, 'roll-id-CCCCC1');
          await tap(tester, 'action-load');
          await tap(tester, 'camera-camera-3');
          await tap(tester, 'lens-plain');
          await tap(tester, 'save');
          final found = server.rolls.last;
          final loading = found['loading']! as Map<String, Object?>;
          server.rolls.last = {
            ...found,
            'loading': {...loading, ...edit(loading)},
          };
          await openRolls(tester);

          expect(server.actions, hasLength(1));
          expect(problems(), ['unconfirmed']);
        });
      }

      testWidgets('holds a load into the camera of a refused unload, and keeps '
          'it held after the camera is free', (tester) async {
        addRollToLoad();
        await openRolls(tester);
        server.online = false;
        await unload(tester);
        await back(tester);
        await load(tester, 'CCCCC1', 'camera-1');
        await back(tester);
        await unload(tester, 'BBBBB1');
        await back(tester);

        server.online = true;
        server.refusal = http.Response('{"code":"INVALID_STATUS"}', 409);
        await tap(tester, 'send-now');
        expect(sentActions(), [('unload', 1), ('unload', 1)]);
        expect(problems(), ['notAllowed', 'cameraInUse']);
        expect(count(tester, 'loaded'), '1');
        expect(count(tester, 'inStock'), '1');

        // Unloaded on the web since.
        server.rolls[0] = {
          ...server.rolls[0],
          'status': 'exposed',
          'version': 2,
          'loading': {
            ...server.rolls[0]['loading']! as Map<String, Object?>,
            'open': false,
          },
        };
        await openRolls(tester);
        expect(server.actions, hasLength(2));
        await review(tester, 'CCCCC1');
        expect(byKey('reason-cameraInUse'), findsOneWidget);
        expect(shows(byKey('entered-cameraId'), 'Mamiya 7'), findsOneWidget);
        expect(byKey('entered-loadedDate'), findsOneWidget);
      });

      testWidgets('does not send a load into a camera that the server says is '
          'in use', (tester) async {
        addRollToLoad();
        await openRolls(tester);
        server.online = false;
        await load(tester);
        await back(tester);
        // Loaded on the web meanwhile.
        server.rolls = [
          ...server.rolls,
          roll('WEB001', {
            'status': 'loaded',
            'loading': {...loading('Free'), 'cameraId': 'camera-3'},
          }),
        ];
        server.online = true;
        await openRolls(tester);

        expect(server.actions, isEmpty);
        expect(problems(), ['cameraInUse']);
        expect(pendingCount, findsNothing);
      });

      testWidgets('keeps a load that the server refuses as camera in use', (
        tester,
      ) async {
        addRollToLoad();
        await openRolls(tester);
        server.online = false;
        await load(tester);
        await back(tester);
        server.online = true;
        server.refusal = http.Response('{"code":"CAMERA_IN_USE"}', 409);
        await tap(tester, 'send-now');

        expect(problems(), ['cameraInUse']);
        expect(count(tester, 'inStock'), '1');
      });

      testWidgets('says in the open form that the camera was taken meanwhile', (
        tester,
      ) async {
        addRollToLoad();
        await openRolls(tester);
        await tap(tester, 'roll-id-CCCCC1');
        await tap(tester, 'action-load');
        await tap(tester, 'camera-camera-3');
        server.rolls = [
          ...server.rolls,
          roll('WEB001', {
            'status': 'loaded',
            'loading': {...loading('Free'), 'cameraId': 'camera-3'},
          }),
        ];
        await tap(tester, 'save');

        expect(byKey('failure-cameraInUse'), findsOneWidget);
        expect(server.actions, isEmpty);
        expect(kept(), isEmpty);
      });

      testWidgets('asks to confirm the back of a camera offline too', (
        tester,
      ) async {
        addRollToLoad();
        server.cameras = [
          camera('camera-3', 'Back', {'format': 'perBack'}),
        ];
        await openRolls(tester);
        server.online = false;
        await load(tester);
        expect(store.content, isNot(contains('"rollId"')));

        await tap(tester, 'back-confirmed');
        await tap(tester, 'save');
        expect(kept(), hasLength(1));
      });

      testWidgets(
        'keeps a load waiting while an earlier load and unload of its '
        'camera are unsent',
        (tester) async {
          addRollToLoad();
          server.rolls = [...server.rolls, roll('DDDDD1')];
          await openRolls(tester);
          server.online = false;
          await load(tester);
          await back(tester);
          await unload(tester, 'CCCCC1');
          await back(tester);
          await load(tester, 'DDDDD1');
          await back(tester);

          server.online = true;
          server.refusal = http.Response('{}', 409);
          await tap(tester, 'send-now');
          expect(sentActions(), [('load', 1)]);

          await tap(tester, 'send-now');
          expect(sentActions(), [
            ('load', 1),
            ('load', 1),
            ('unload', 2),
            ('load', 1),
          ]);
          expect(pendingCount, findsNothing);
        },
      );

      testWidgets('keeps a load waiting while the unload of its camera gets no '
          'clear answer', (tester) async {
        addRollToLoad();
        await openRolls(tester);
        server.online = false;
        await unload(tester);
        await back(tester);
        await load(tester, 'CCCCC1', 'camera-1');
        await back(tester);

        server.online = true;
        server.refusal = http.Response('{}', 409);
        await tap(tester, 'send-now');
        expect(sentActions(), [('unload', 1)]);
        expect(problems(), [null, null]);

        await tap(tester, 'send-now');
        expect(sentActions(), [('unload', 1), ('unload', 1), ('load', 1)]);
        expect(pendingCount, findsNothing);
      });

      /// Loaded on the web: a roll in the camera of a pending load.
      void takeCamera() => server.rolls = [
        ...server.rolls,
        roll('WEB001', {
          'status': 'loaded',
          'loading': {...loading('Free'), 'cameraId': 'camera-3'},
        }),
      ];

      testWidgets('keeps a load held for its taken camera when sending stops '
          'before it', (tester) async {
        addRollToLoad();
        await openRolls(tester);
        server.online = false;
        await unload(tester);
        await back(tester);
        await load(tester);
        await back(tester);
        takeCamera();
        server.online = true;
        // The earlier change of another roll gets no answer.
        server.loseNext = true;
        await openRolls(tester);
        expect(problems(), [null, 'cameraInUse']);

        // Freed on the web since.
        server.rolls.removeLast();
        await openRolls(tester);
        expect(sentActions(), [('unload', 1), ('unload', 1)]);
        expect(problems(), ['cameraInUse']);
      });

      testWidgets('does not send the load of an open form that an earlier send '
          'found taken', (tester) async {
        addRollToLoad();
        await openRolls(tester);
        server.online = false;
        await unload(tester);
        await back(tester);
        server.online = true;
        await tap(tester, 'roll-id-CCCCC1');
        await tap(tester, 'action-load');
        await tap(tester, 'camera-camera-3');
        takeCamera();
        await tap(tester, 'save');

        expect(byKey('failure-cameraInUse'), findsOneWidget);
        expect(sentActions(), [('unload', 1)]);
        expect(kept(), isEmpty);
      });

      testWidgets('applies no later change of a roll over a loading made '
          'elsewhere', (tester) async {
        addRollToLoad();
        await openRolls(tester);
        server.online = false;
        await unload(tester);
        await back(tester);
        await load(tester);
        await back(tester);
        await unload(tester, 'CCCCC1');
        await back(tester);
        // Loaded into another camera on the web, at the version of the load.
        server.rolls.last = {
          ...server.rolls.last,
          'status': 'loaded',
          'version': 2,
          'loading': {...loading('Web camera'), 'id': 'web'},
        };
        server.online = true;
        // Sending stops before it reaches the roll.
        server.loseNext = true;
        await openRolls(tester);

        expect(count(tester, 'exposed'), '1');
        await tap(tester, 'roll-id-CCCCC1');
        expect(byKey('action-unload'), findsOneWidget);
      });

      testWidgets('takes no unload dated before the pending load', (
        tester,
      ) async {
        addRollToLoad();
        await openRolls(tester);
        server.online = false;
        await load(tester);
        await back(tester);
        await tap(tester, 'roll-id-CCCCC1');
        await tap(tester, 'action-unload');
        // The day before the load, which is dated today.
        await tap(tester, 'unloadedDate');
        await tester.tap(find.text('29'));
        await tester.tap(find.text('OK'));
        await tester.pumpAndSettle();
        await tap(tester, 'save');
        expect(kept(), hasLength(1));

        await tap(tester, 'unloadedDate');
        await tester.tap(find.text('30'));
        await tester.tap(find.text('OK'));
        await tester.pumpAndSettle();
        await tap(tester, 'save');
        expect(kept(), hasLength(2));
      });

      testWidgets('shows what was chosen for a refused load after the gear is '
          'deleted', (tester) async {
        addRollToLoad();
        await openRolls(tester);
        server.online = false;
        await tap(tester, 'roll-id-CCCCC1');
        await tap(tester, 'action-load');
        await tap(tester, 'camera-camera-3');
        await tap(tester, 'lens-plain');
        await tap(tester, 'save');
        await back(tester);

        // Deleted on the web since.
        server.cameras.removeLast();
        server.lenses = [];
        server.refusal = http.Response('{"code":"INVALID_INPUT"}', 400);
        server.online = true;
        await openRolls(tester);

        await review(tester, 'CCCCC1');
        expect(shows(byKey('entered-cameraId'), 'Free'), findsOneWidget);
        expect(shows(byKey('entered-lensIds'), 'plain'), findsOneWidget);
      });

      testWidgets('keeps a refused change and what was entered, and says so on '
          'Home', (tester) async {
        await refusedUnload(tester);
        expect(pendingCount, findsNothing);
        expect(byKey('attention-roll'), findsOneWidget);
        expect(count(tester, 'loaded'), '2');

        await review(tester);
        expect(byKey('reason-notAllowed'), findsOneWidget);
        expect(shows(byKey('entered-exposedFrames'), '10'), findsOneWidget);
        await back(tester);
        await tap(tester, 'nav-home');
        expect(byKey('attention'), findsOneWidget);
      });

      testWidgets('holds a later change of the roll, and still sends others', (
        tester,
      ) async {
        await refusedUnload(tester);
        server.online = false;
        await unload(tester);
        expect(find.text(text.changeHeld), findsOneWidget);
        await back(tester);
        await unload(tester, 'BBBBB1');
        await back(tester);

        server.online = true;
        await tap(tester, 'send-now');
        expect(server.actions, hasLength(2));
        expect(status('id-AAAAA1'), 'loaded');
        expect(status('id-BBBBB1'), 'exposed');
        expect(kept(), hasLength(2));
      });

      testWidgets('does not send over a change made elsewhere', (tester) async {
        await openRolls(tester);
        server.online = false;
        await unload(tester);
        await back(tester);
        server.rolls[0] = {...server.rolls[0], 'version': 2};
        server.online = true;
        await pull(tester, 'rolls-all');

        expect(server.actions, isEmpty);
        expect((kept().single as Map)['body']['expectedVersion'], 1);
        await review(tester);
        expect(byKey('reason-changed'), findsOneWidget);
      });

      testWidgets('does not take a change behind an unanswered one for '
          'refused', (tester) async {
        await openRolls(tester);
        server.online = false;
        await unload(tester);
        await back(tester);
        addLaterChange();
        server.online = true;
        // No code: it stays unsent, and the later one with it.
        server.refusal = http.Response('{}', 409);
        await openRolls(tester);

        expect(server.actions, hasLength(1));
        expect(
          [for (final change in kept()) (change as Map)['problem']],
          [null, null],
        );
      });

      for (final (moved, reason) in [
        (false, 'notAllowed'),
        (true, 'unconfirmed'),
      ]) {
        testWidgets('reads the roll before a refused retry is taken for '
            '$reason', (tester) async {
          await openRolls(tester);
          server.loseNext = true;
          await unload(tester);
          await back(tester);
          server.refusal = http.Response('{"code":"INVALID_STATUS"}', 409);
          final held = server.heldAction = Completer();
          await tester.tap(byKey('send-now'));
          await tester.pump();
          await tester.pump();
          // Between the retry and its answer, the first request lands.
          if (moved) server.rolls[0] = {...server.rolls[0], 'version': 2};
          held.complete();
          await tester.pumpAndSettle();

          expect((kept().single as Map)['problem'], reason);
        });
      }

      for (final (name, answer) in [
        ('a server error', http.Response('{}', 500)),
        ('a page that is not JSON', http.Response('<html>', 400)),
        ('an answer without a code', http.Response('{}', 409)),
        ('a success that is not the roll', http.Response('<html>', 200)),
      ]) {
        testWidgets('holds only the roll of a change answered with $name, and '
            'offers to discard it', (tester) async {
          await openRolls(tester);
          server.online = false;
          await unload(tester);
          await back(tester);
          await unload(tester, 'BBBBB1');
          await back(tester);
          server.online = true;
          server.refusal = answer;
          await tap(tester, 'send-now');

          expect(status('id-BBBBB1'), 'exposed');
          expect(kept(), hasLength(1));
          // Opening the roll sends it again.
          server.refusal = answer;
          await review(tester);
          expect(byKey('reason-badAnswer'), findsOneWidget);
          await tap(tester, 'discard-change');
          expect(find.text(text.discardUncertain), findsOneWidget);
          await tap(tester, 'confirm-discard-change');
          expect(kept(), isEmpty);
        });
      }

      testWidgets('keeps sending a change that got a server error', (
        tester,
      ) async {
        await openRolls(tester);
        server.online = false;
        await unload(tester);
        await back(tester);
        server.online = true;
        server.refusal = http.Response('{}', 500);
        await tap(tester, 'send-now');
        expect(byKey('attention-roll'), findsOneWidget);

        await tap(tester, 'send-now');

        expect(server.actions, hasLength(2));
        expect(status('id-AAAAA1'), 'exposed');
        expect(kept(), isEmpty);
        expect(byKey('attention-roll'), findsNothing);
      });

      testWidgets('takes no gateway error for an answer', (tester) async {
        await openRolls(tester);
        server.online = false;
        await unload(tester);
        await back(tester);
        await unload(tester, 'BBBBB1');
        await back(tester);
        server.online = true;
        server.refusal = http.Response('', 503);
        await tap(tester, 'send-now');

        expect(server.actions, hasLength(1));
        expect(byKey('attention-roll'), findsNothing);
      });

      testWidgets('waits to classify a refused retry that it cannot check', (
        tester,
      ) async {
        await openRolls(tester);
        server.loseNext = true;
        await unload(tester);
        await back(tester);
        server.refusal = http.Response('{"code":"INVALID_STATUS"}', 409);
        final held = server.heldAction = Completer();
        await tester.tap(byKey('send-now'));
        await tester.pump();
        await tester.pump();
        server.rollsFail = true;
        held.complete();
        await tester.pumpAndSettle();

        expect((kept().single as Map)['problem'], isNull);
        expect(shows(pendingCount, '1'), findsOneWidget);
      });

      testWidgets('discards only after the roll is read from the server', (
        tester,
      ) async {
        await refusedUnload(tester);
        server.online = false;
        await review(tester);
        await tester.tap(byKey('discard-change'));
        await tester.pumpAndSettle();
        expect(byKey('confirm-discard-change'), findsNothing);
        expect(kept(), hasLength(1));

        server.online = true;
        await pull(tester, 'roll-details');
        await tap(tester, 'discard-change');
        await tap(tester, 'cancel-discard-change');
        expect(kept(), hasLength(1));
        await tap(tester, 'discard-change');
        await tap(tester, 'confirm-discard-change');
        expect(kept(), isEmpty);
        expect(byKey('discard-change'), findsNothing);
        expect(server.actions, hasLength(1));
      });

      testWidgets('says that an uncertain change may have been recorded', (
        tester,
      ) async {
        await openRolls(tester);
        server.loseNextAnswer = true;
        await unload(tester);
        await back(tester);
        await pull(tester, 'rolls-all');
        await review(tester);
        await tap(tester, 'discard-change');
        expect(find.text(text.discardUncertain), findsOneWidget);
      });

      testWidgets('holds the later changes of a discarded one, and keeps them '
          'held', (tester) async {
        await refusedUnload(tester);
        addLaterChange();
        await openRolls(tester);
        await review(tester);
        await tester.tap(byKey('discard-change').first);
        await tester.pumpAndSettle();
        expect(byKey('dependent-returnToStock'), findsOneWidget);
        await tap(tester, 'confirm-discard-change');

        // The roll reaches the version that the later change was made for.
        server.rolls[0] = {...server.rolls[0], 'version': 2};
        await openRolls(tester);
        expect(server.actions, hasLength(1));
        expect((kept().single as Map)['id'], 'later');
        await review(tester);
        expect(byKey('reason-earlierPending'), findsOneWidget);
      });

      testWidgets('keeps everything when a discard cannot be saved', (
        tester,
      ) async {
        await refusedUnload(tester);
        addLaterChange();
        await openRolls(tester);
        await review(tester);
        await tester.tap(byKey('discard-change').first);
        await tester.pumpAndSettle();
        store.writeFails = true;
        await tap(tester, 'confirm-discard-change');

        expect(find.text(text.discardFailed), findsOneWidget);
        expect(byKey('discard-change'), findsNWidgets(2));
        store.writeFails = false;
        await openRolls(tester);
        expect(kept(), hasLength(2));
        expect((kept().last as Map)['problem'], isNull);
        expect(server.actions, hasLength(1));
      });

      testWidgets('discards while another change is being sent', (
        tester,
      ) async {
        await refusedUnload(tester);
        addLaterChange();
        await openRolls(tester);
        server.online = false;
        await unload(tester, 'BBBBB1');
        await back(tester);
        // The other roll's change goes first, so that the sync has yet to
        // reach the ones discarded while it sends.
        final content = jsonDecode(store.content!) as Map<String, dynamic>;
        final pending = content['pending'] as List;
        content['pending'] = [pending.removeLast(), ...pending];
        store.content = jsonEncode(content);
        // The version that the later change was made for.
        server.rolls[0] = {...server.rolls[0], 'version': 2};
        server.online = true;
        server.loseNext = true;
        await openRolls(tester);
        server.loseNext = true;
        await review(tester);
        await tester.tap(byKey('discard-change').first);
        await tester.pumpAndSettle();

        // The sync starts while the dialog is open, and is still sending when
        // the discard is confirmed.
        final held = server.heldAction = Completer();
        await resume(tester);
        await tap(tester, 'confirm-discard-change');
        held.complete();
        await tester.pumpAndSettle();

        expect(status('id-BBBBB1'), 'exposed');
        expect((kept().single as Map)['id'], 'later');
        expect((kept().single as Map)['problem'], 'earlierPending');
        expect(
          server.requests.where(
            (sent) => sent.url.path.contains('id-AAAAA1/actions'),
          ),
          hasLength(1),
        );
      });

      testWidgets('does not unlock Discard with an older read when a later one '
          'fails', (tester) async {
        await refusedUnload(tester);
        server.online = false;
        await unload(tester, 'BBBBB1');
        await back(tester);
        server.online = true;
        final held = server.heldAction = Completer();
        await resume(tester);
        // The review joins the sync, whose next read fails.
        await review(tester);
        server.rollsFail = true;
        held.complete();
        await tester.pumpAndSettle();

        expect(
          tester.widget<OutlinedButton>(byKey('discard-change')).onPressed,
          isNull,
        );
      });

      testWidgets('holds an action on a roll with a change that needs '
          'attention', (tester) async {
        await refusedUnload(tester);
        await review(tester);
        await tap(tester, 'action-discard');
        await tester.enterText(byKey('reason'), 'Fogged');
        await tap(tester, 'save');

        expect(server.actions, hasLength(1));
        expect(find.text(text.changeHeld), findsOneWidget);
        expect(problems(), ['notAllowed', null]);
      });

      testWidgets('says that a change refused while its form is open was '
          'refused', (tester) async {
        await openRolls(tester);
        await tap(tester, 'roll-id-AAAAA1');
        await tap(tester, 'action-unload');
        await tester.enterText(byKey('exposedFrames'), '10');
        server.refusal = http.Response('', 502);
        final held = server.heldAction = Completer();
        await tester.tap(byKey('save'));
        await tester.pump();
        await tester.pump();
        await resume(tester, settle: false);
        // The retry of the unanswered request is refused.
        server.refusal = http.Response('{"code":"INVALID_STATUS"}', 409);
        held.complete();
        await tester.pumpAndSettle();

        expect(find.text(text.changeWasRefused), findsOneWidget);
        expect(find.text(text.changeNotConfirmed), findsNothing);
      });

      for (final (name, refusedFirst) in [('before', false), ('after', true)]) {
        testWidgets('keeps a change refused while its form was open, left '
            '$name the refusal arrived', (tester) async {
          await openRolls(tester);
          await tap(tester, 'roll-id-AAAAA1');
          await tap(tester, 'action-unload');
          await tester.enterText(byKey('exposedFrames'), '10');
          server.refusal = http.Response('{"code":"INVALID_STATUS"}', 409);
          final answer = server.heldAction = Completer();
          await tester.tap(byKey('save'));
          await tester.pump();
          await tester.pump();
          // The read that follows the refusal is held too.
          final read = server.held = Completer();
          if (refusedFirst) answer.complete();
          await tester.pump();
          await tester.tap(find.byType(BackButton));
          await tester.pump(const Duration(seconds: 1));
          await tester.tap(byKey('leave'));
          await tester.pump(const Duration(seconds: 1));
          if (!refusedFirst) answer.complete();
          read.complete();
          await tester.pumpAndSettle();

          expect((kept().single as Map)['problem'], 'notAllowed');
        });
      }

      testWidgets('shows a refusal that arrives under the leave prompt', (
        tester,
      ) async {
        await openRolls(tester);
        await tap(tester, 'roll-id-AAAAA1');
        await tap(tester, 'action-unload');
        await tester.enterText(byKey('exposedFrames'), '10');
        server.refusal = http.Response('{"code":"INVALID_STATUS"}', 409);
        final answer = server.heldAction = Completer();
        await tester.tap(byKey('save'));
        await tester.pump();
        await tester.pump();
        await tester.tap(find.byType(BackButton));
        await tester.pump(const Duration(seconds: 1));
        answer.complete();
        await tester.pumpAndSettle();

        expect(byKey('leave'), findsNothing);
        expect(byKey('failure-notAllowed'), findsOneWidget);
        expect(kept(), isEmpty);
      });

      testWidgets('keeps every change and stops when the server does not trust '
          'the app', (tester) async {
        await openRolls(tester);
        server.online = false;
        await unload(tester);
        await back(tester);
        await unload(tester, 'BBBBB1');
        await back(tester);
        server.online = true;
        server.refusal = http.Response('{"code":"ORIGIN_DENIED"}', 403);
        await tap(tester, 'send-now');

        expect(server.actions, hasLength(1));
        expect(
          [for (final change in kept()) (change as Map)['problem']],
          [null, null],
        );
        await tap(tester, 'send-now');
        expect(kept(), isEmpty);
      });

      for (final (name, status, answer) in [
        ('the session ended', 401, '{}'),
        ('the server does not trust the app', 403, '{"code":"ORIGIN_DENIED"}'),
      ]) {
        for (final (unanswered, reason) in [
          (false, 'changed'),
          (true, 'unconfirmed'),
        ]) {
          testWidgets('takes a change rejected because $name for one that '
              '${unanswered ? 'may' : 'cannot'} be recorded', (tester) async {
            await openRolls(tester);
            server.online = false;
            await unload(tester);
            await back(tester);
            server.online = true;
            if (unanswered) {
              server.loseNext = true;
              await tap(tester, 'send-now');
            }
            server.refusal = http.Response(answer, status);
            await tap(tester, 'send-now');
            if (status == 401) expect(signedOut(), findsOneWidget);

            // Changed elsewhere before it is sent again.
            server.rolls[0] = {...server.rolls[0], 'version': 2};
            if (status == 401) {
              await openRolls(tester);
            } else {
              await tap(tester, 'send-now');
            }

            expect((kept().single as Map)['problem'], reason);
          });
        }
      }

      testWidgets('shows which entries of a change were refused', (
        tester,
      ) async {
        await openRolls(tester);
        server.online = false;
        await unload(tester);
        await back(tester);
        server.online = true;
        server.refusal = http.Response(
          '{"code":"INVALID_INPUT",'
          '"fields":{"exposedFrames":"Too many.","shootingNotes":"Required."}}',
          400,
        );
        await pull(tester, 'rolls-all');
        await review(tester);

        expect(byKey('refused-exposedFrames'), findsOneWidget);
        // Nothing was entered for it, and it is still named.
        expect(byKey('refused-shootingNotes'), findsOneWidget);
        expect(byKey('refused-unloadedDate'), findsNothing);
      });

      Finder inside(String parent, String child) =>
          find.descendant(of: byKey(parent), matching: byKey(child));

      testWidgets('shows, before a discard, the load on another roll that is '
          'held for the camera', (tester) async {
        addRollToLoad();
        await openRolls(tester);
        server.online = false;
        await unload(tester);
        await back(tester);
        await load(tester, 'CCCCC1', 'camera-1');
        await back(tester);
        server.online = true;
        server.refusal = http.Response('{"code":"INVALID_STATUS"}', 409);
        await pull(tester, 'rolls-all');
        await review(tester);
        await tester.tap(byKey('discard-change'));
        await tester.pumpAndSettle();
        expect(inside('dependent-load', 'held-roll-id-CCCCC1'), findsOne);
        await tap(tester, 'confirm-discard-change');

        expect(problems(), ['cameraInUse']);
      });

      Future<void> undo(WidgetTester tester) async {
        await tester.tap(byKey('undo-change').first);
        await tester.pumpAndSettle();
        await tap(tester, 'confirm-undo-change');
      }

      testWidgets('removes a change that was never sent', (tester) async {
        await openRolls(tester);
        server.online = false;
        await unload(tester);
        await tester.tap(byKey('undo-change'));
        await tester.pumpAndSettle();
        await tap(tester, 'cancel-undo-change');
        expect(kept(), hasLength(1));
        await undo(tester);

        expect(kept(), isEmpty);
        expect(byKey('undo-change'), findsNothing);
        expect(byKey('action-unload'), findsOneWidget);
        await back(tester);
        expect(pendingCount, findsNothing);
        server.online = true;
        await resume(tester);
        expect(server.actions, isEmpty);
      });

      testWidgets('removes only the chosen change, and shows and holds the '
          'later ones of the roll', (tester) async {
        await openRolls(tester);
        server.online = false;
        await unload(tester);
        await tap(tester, 'action-discard');
        await tester.enterText(byKey('reason'), 'fogged');
        await tap(tester, 'save');
        await tester.tap(byKey('undo-change').first);
        await tester.pumpAndSettle();
        expect(byKey('dependent-discard'), findsOneWidget);
        await tap(tester, 'confirm-undo-change');

        expect((kept().single as Map)['problem'], 'earlierPending');
        expect(byKey('reason-earlierPending'), findsOneWidget);
        expect(byKey('action-unload'), findsOneWidget);
        await back(tester);
        expect(pendingCount, findsNothing);
        expect(count(tester, 'loaded'), '2');
        expect(count(tester, 'discarded'), '0');
        server.online = true;
        await resume(tester);
        expect(server.actions, isEmpty);
      });

      testWidgets('keeps the earlier change of the roll when a later one is '
          'undone', (tester) async {
        await openRolls(tester);
        server.online = false;
        await unload(tester);
        await tap(tester, 'action-discard');
        await tester.enterText(byKey('reason'), 'fogged');
        await tap(tester, 'save');
        await tester.ensureVisible(byKey('undo-change').last);
        await tester.tap(byKey('undo-change').last);
        await tester.pumpAndSettle();
        await tap(tester, 'confirm-undo-change');

        expect((kept().single as Map)['problem'], isNull);
        server.online = true;
        await resume(tester);
        expect(server.actions.single['action'], 'unload');
      });

      testWidgets('holds the load of a camera that an undone unload would have '
          'freed', (tester) async {
        addRollToLoad();
        await openRolls(tester);
        server.online = false;
        await unload(tester);
        await back(tester);
        await load(tester, 'CCCCC1', 'camera-1');
        await back(tester);
        await tap(tester, 'roll-id-AAAAA1');
        await tester.tap(byKey('undo-change'));
        await tester.pumpAndSettle();
        expect(inside('dependent-load', 'held-roll-id-CCCCC1'), findsOne);
        expect(inside('dependent-load', 'entered-cameraId'), findsOne);
        await tap(tester, 'confirm-undo-change');

        expect((kept().single as Map)['problem'], 'cameraInUse');
        await back(tester);
        expect(count(tester, 'loaded'), '2');
        expect(count(tester, 'inStock'), '1');
        server.online = true;
        await resume(tester);
        expect(server.actions, isEmpty);
      });

      testWidgets('offers no undo of a change whose request got no answer', (
        tester,
      ) async {
        await openRolls(tester);
        server.loseNext = true;
        await unload(tester);

        expect(kept(), hasLength(1));
        expect(byKey('undo-change'), findsNothing);
      });

      testWidgets('withdraws Undo once the change is being sent', (
        tester,
      ) async {
        await openRolls(tester);
        server.online = false;
        await unload(tester);
        expect(byKey('undo-change'), findsOneWidget);
        server.online = true;
        // The other lists answer first, so that nothing else redraws the screen
        // once the change is sent.
        final read = server.held = Completer();
        final held = server.heldAction = Completer();
        await resume(tester);
        read.complete();
        await tester.pumpAndSettle();

        expect(server.actions, hasLength(1));
        expect(byKey('undo-change'), findsNothing);
        held.complete();
        await tester.pumpAndSettle();
      });

      testWidgets('does not undo a change sent while the dialog was open', (
        tester,
      ) async {
        await openRolls(tester);
        server.online = false;
        await unload(tester);
        await tester.tap(byKey('undo-change'));
        await tester.pumpAndSettle();
        server.online = true;
        final held = server.heldAction = Completer();
        await resume(tester);
        await tap(tester, 'confirm-undo-change');

        expect(byKey('undo-attempted'), findsOneWidget);
        expect(kept(), hasLength(1));
        held.complete();
        await tester.pumpAndSettle();
        expect(status('id-AAAAA1'), 'exposed');
        expect(kept(), isEmpty);
      });

      testWidgets('does not send a change whose undo is still being saved', (
        tester,
      ) async {
        await openRolls(tester);
        server.online = false;
        await unload(tester);
        await back(tester);
        await unload(tester, 'BBBBB1');
        await back(tester);
        // The first change gets no code back, which writes nothing, so the
        // sync goes straight on to the second.
        server
          ..online = true
          ..refusal = http.Response('{}', 400);
        final held = server.heldAction = Completer();
        await resume(tester);
        await tap(tester, 'roll-id-BBBBB1');
        await tester.tap(byKey('undo-change'));
        await tester.pumpAndSettle();
        final write = store.heldWrite = Completer();
        await tap(tester, 'confirm-undo-change');
        held.complete();
        await tester.pumpAndSettle();
        write.complete();
        await tester.pumpAndSettle();

        expect(server.actions, hasLength(1));
        expect(status('id-BBBBB1'), 'loaded');
        expect(kept(), hasLength(1));
      });

      testWidgets('keeps the change when the undo cannot be saved', (
        tester,
      ) async {
        await openRolls(tester);
        server.online = false;
        await unload(tester);
        store.writeFails = true;
        await undo(tester);

        expect(byKey('undo-notSaved'), findsOneWidget);
        expect(byKey('undo-change'), findsOneWidget);
        store.writeFails = false;
        server.online = true;
        await resume(tester);
        expect(server.actions, hasLength(1));
      });

      testWidgets('keeps the changes of a copy that could not be removed '
          'before', (tester) async {
        await openRolls(tester);
        store.clearFails = true;
        await tap(tester, 'menu');
        await tap(tester, 'settings');
        await tester.scrollUntilVisible(
          byKey('sign-out'),
          100,
          scrollable: find.byType(Scrollable).last,
        );
        await tap(tester, 'sign-out');

        server.alive = true;
        await openRolls(tester);
        server.online = false;
        await unload(tester);
        // The removal would work now, and must not take the new changes.
        store.clearFails = false;
        await openRolls(tester);
        expect(shows(pendingCount, '1'), findsOneWidget);
      });

      Future<void> pickToday(WidgetTester tester, String key) async {
        await tap(tester, key);
        await tester.tap(find.text('OK'));
        await tester.pumpAndSettle();
      }

      Future<void> choose(WidgetTester tester, String key, String item) async {
        await tap(tester, key);
        await tester.tap(byKey(item).last);
        await tester.pumpAndSettle();
      }

      /// Fills an action's form on the roll on screen, and saves.
      Future<void> record(WidgetTester tester, String action) async {
        await tap(tester, 'action-$action');
        switch (action) {
          case 'sendToLab':
            await choose(tester, 'developmentBy', 'by-lab');
            await choose(tester, 'developmentLabId', 'lab-lab-1');
            await pickToday(tester, 'submissionDate');
          case 'markDeveloped':
            await pickToday(tester, 'developedDate');
          case 'addScan':
            await pickToday(tester, 'scanDate');
            await tester.enterText(byKey('scanNotes'), 'Flat');
          case 'discard':
            await tester.enterText(byKey('reason'), 'Fogged');
        }
        await tap(tester, 'save');
      }

      /// A roll that has the status that allows [action].
      Map<String, Object?> ready(String action) => roll('CCCCC1', {
        'status': switch (action) {
          'sendToLab' || 'markDeveloped' || 'discard' => 'exposed',
          'addScan' => 'developed',
          _ => 'discarded',
        },
      });

      testWidgets('records the later steps of a roll with no connection, and '
          'sends them in order', (tester) async {
        server.rolls = [ready('sendToLab')];
        await openRolls(tester);
        server.online = false;
        await tap(tester, 'roll-id-CCCCC1');
        for (final (action, next) in [
          ('sendToLab', 'addScan'),
          ('addScan', 'markDeveloped'),
          ('markDeveloped', 'addScan'),
          ('discard', 'returnToStock'),
          ('returnToStock', 'load'),
        ]) {
          await record(tester, action);
          expect(find.text(text.savedOnPhone), findsOneWidget, reason: action);
          expect(byKey('action-$next'), findsOneWidget, reason: action);
          expect(kept(), isNotEmpty);
          ScaffoldMessenger.of(tester.element(byKey('action-$next')))
              .removeCurrentSnackBar();
        }
        expect(problems(), [null, null, null, null, null]);
        await back(tester);
        expect(count(tester, 'inStock'), '1');
        expect(shows(pendingCount, '5'), findsOneWidget);

        server.online = true;
        await tap(tester, 'send-now');
        expect(sentActions(), [
          ('sendToLab', 1),
          ('addScan', 2),
          ('markDeveloped', 3),
          ('discard', 4),
          ('returnToStock', 5),
        ]);
        expect(server.actions[2]['developmentLabId'], 'lab-1');
        expect(server.actions[2]['submissionDate'], '2026-06-30');
        expect(pendingCount, findsNothing);
      });

      testWidgets('shows what an unsent change cleared', (tester) async {
        server.rolls = [
          {...ready('markDeveloped'), 'negativeCode': 'N-1'},
        ];
        await openRolls(tester);
        server.online = false;
        await tap(tester, 'roll-id-CCCCC1');
        await tap(tester, 'action-markDeveloped');
        await tester.enterText(byKey('negativeCode'), '');
        await tap(tester, 'save');

        expect(byKey('entered-negativeCode'), findsOne);
        expect(byKey('entered-processingNotes'), findsNothing);
      });

      testWidgets('shows a roll sent to a lab offline on Home', (tester) async {
        server.rolls = [ready('sendToLab')];
        await openRolls(tester);
        server.online = false;
        await tap(tester, 'roll-id-CCCCC1');
        await record(tester, 'sendToLab');
        await openRolls(tester);
        await tap(tester, 'nav-home');

        expect(find.textContaining('Film Lab'), findsOneWidget);
      });

      for (final action in [
        'sendToLab',
        'markDeveloped',
        'discard',
        'returnToStock',
      ]) {
        testWidgets('never sends $action again after a lost answer', (
          tester,
        ) async {
          server.rolls = [ready(action)];
          await openRolls(tester);
          await tap(tester, 'roll-id-CCCCC1');
          server.loseNextAnswer = true;
          await record(tester, action);
          await back(tester);
          await pull(tester, 'rolls-all');

          expect(server.actions, hasLength(1));
          expect(problems(), ['unconfirmed']);
        });
      }

      testWidgets('takes a scan read back with a lost answer for saved', (
        tester,
      ) async {
        server.rolls = [ready('addScan')];
        await openRolls(tester);
        await tap(tester, 'roll-id-CCCCC1');
        server.loseNextAnswer = true;
        await record(tester, 'addScan');
        await back(tester);
        await pull(tester, 'rolls-all');

        expect(server.actions, hasLength(1));
        expect(kept(), isEmpty);
      });

      for (final (what, change) in <(String, Map<String, Object?>)>[
        ('other entries', {'version': 2}),
        ('a later version', {'version': 3}),
      ]) {
        testWidgets('does not take for saved a lost scan with $what', (
          tester,
        ) async {
          server.rolls = [ready('addScan')];
          await openRolls(tester);
          await tap(tester, 'roll-id-CCCCC1');
          server.loseNextAnswer = true;
          await record(tester, 'addScan');
          final saved = server.rolls.single;
          server.rolls = [
            {
              ...saved,
              ...change,
              if (what == 'other entries')
                'scans': [
                  {
                    ...(saved['scans']! as List).single as Map<String, Object?>,
                    'notes': 'Theirs',
                  },
                ],
            },
          ];
          await back(tester);
          await pull(tester, 'rolls-all');

          expect(server.actions, hasLength(1));
          expect(problems(), ['unconfirmed']);
        });
      }

      testWidgets('retries a lost scan with the same ID and entries', (
        tester,
      ) async {
        server.rolls = [ready('addScan')];
        await openRolls(tester);
        await tap(tester, 'roll-id-CCCCC1');
        server.loseNext = true;
        await record(tester, 'addScan');
        await back(tester);
        await pull(tester, 'rolls-all');

        expect(server.actions, hasLength(2));
        expect(server.actions.last, server.actions.first);
        expect(server.rolls.single['scans'], hasLength(1));
        expect(kept(), isEmpty);
      });

      /// Discards the loaded roll offline, then loads another into its camera.
      Future<void> discardThenLoad(WidgetTester tester) async {
        server.rolls = [...server.rolls, roll('CCCCC1')];
        await openRolls(tester);
        server.online = false;
        await review(tester);
        await record(tester, 'discard');
        await back(tester);
        await load(tester, 'CCCCC1', 'camera-1');
        await back(tester);
      }

      testWidgets('frees the camera of a roll discarded offline, with the '
          "phone's date", (tester) async {
        await discardThenLoad(tester);
        expect(problems(), [null, null]);
        expect(count(tester, 'discarded'), '1');

        server.online = true;
        await tap(tester, 'send-now');
        expect(sentActions(), [('discard', 1), ('load', 1)]);
        expect(server.actions.first['unloadedDate'], '2026-06-30');
        expect(pendingCount, findsNothing);
      });

      testWidgets('holds the load of a camera whose discard is refused', (
        tester,
      ) async {
        await discardThenLoad(tester);
        server.online = true;
        server.refusal = http.Response('{"code":"INVALID_STATUS"}', 409);
        await tap(tester, 'send-now');

        expect(sentActions(), [('discard', 1)]);
        expect(problems(), ['notAllowed', 'cameraInUse']);
      });

      testWidgets('holds the chain of a refused change and keeps what was '
          'entered', (tester) async {
        server.rolls = [ready('sendToLab')];
        await openRolls(tester);
        server.online = false;
        await tap(tester, 'roll-id-CCCCC1');
        await record(tester, 'sendToLab');
        await record(tester, 'addScan');
        await record(tester, 'discard');
        await back(tester);

        server.online = true;
        server.refusal = http.Response('{"code":"INVALID_STATUS"}', 409);
        await tap(tester, 'send-now');
        expect(sentActions(), [('sendToLab', 1)]);
        expect(problems(), ['notAllowed', null, null]);
        expect(count(tester, 'exposed'), '1');

        await review(tester, 'CCCCC1');
        expect(byKey('reason-earlierPending'), findsNWidgets(2));
        expect(shows(byKey('entered-developmentLabId'), 'Film Lab'), findsOne);
        expect(byKey('entered-submissionDate'), findsOneWidget);
        expect(shows(byKey('entered-notes'), 'Flat'), findsOneWidget);
        expect(shows(byKey('entered-reason'), 'Fogged'), findsOneWidget);
      });

      /// Marks the roll developed offline, then has the server refuse it.
      Future<void> refuseDevelopment(
        WidgetTester tester,
        Map<String, Object?> entries, [
        Future<void> Function()? edit,
      ]) async {
        server.rolls = [
          roll('CCCCC1', {'status': 'sentToLab', ...entries}),
        ];
        await openRolls(tester);
        server.online = false;
        await tap(tester, 'roll-id-CCCCC1');
        await tap(tester, 'action-markDeveloped');
        await edit?.call();
        await tap(tester, 'save');
        await back(tester);
        server.online = true;
        server.refusal = http.Response('{"code":"INVALID_STATUS"}', 409);
        await tap(tester, 'send-now');
        await review(tester, 'CCCCC1');
      }

      testWidgets('names in a refused change a lab that only the roll names', (
        tester,
      ) async {
        server.labs = [];
        await refuseDevelopment(tester, {
          'developmentLabId': 'gone',
          'developmentLabName': 'Old Lab',
        });

        expect(shows(byKey('entered-developmentLabId'), 'Old Lab'), findsOne);
      });

      testWidgets('shows what a refused change cleared', (tester) async {
        await refuseDevelopment(
          tester,
          {'negativeCode': 'N-1', 'pushPull': 1},
          () async {
            await tester.enterText(byKey('negativeCode'), '');
            await choose(tester, 'pushPull', 'stops-0');
          },
        );

        expect(shows(byKey('entered-negativeCode'), text.cleared), findsOne);
        expect(shows(byKey('entered-pushPull'), '0'), findsOne);
        expect(byKey('entered-processingNotes'), findsNothing);
      });

      testWidgets('keeps the entries of a processing form that is refused at '
          'once', (tester) async {
        server.rolls = [ready('sendToLab')];
        await openRolls(tester);
        await tap(tester, 'roll-id-CCCCC1');
        server.refusal = http.Response('{"code":"INVALID_INPUT"}', 400);
        await record(tester, 'sendToLab');

        expect(byKey('failure-invalid'), findsOneWidget);
        expect(shows(byKey('developmentLabId'), 'Film Lab'), findsOneWidget);
        await tap(tester, 'save');
        expect(server.actions.last, server.actions.first);
      });

      testWidgets('refuses offline the dates and the reason that the server '
          'would refuse', (tester) async {
        final long = 'n' * 1999;
        server.rolls = [
          roll('CCCCC1', {
            'status': 'sentToLab',
            'submissionDate': '2026-07-02',
          }),
          roll('DDDDD1', {
            'status': 'developed',
            'developedDate': '2026-07-02',
            'notes': long,
          }),
          roll('EEEEE1', {
            'status': 'sentToLab',
            'scans': [
              scan({'scanDate': '2026-06-01'}),
            ],
          }),
        ];
        await openRolls(tester);
        server.online = false;
        for (final (shortId, action) in [
          ('CCCCC1', 'markDeveloped'),
          ('DDDDD1', 'addScan'),
          ('DDDDD1', 'discard'),
          ('EEEEE1', 'markDeveloped'),
        ]) {
          await review(tester, shortId);
          await record(tester, action);
          expect(byKey('save'), findsOneWidget, reason: '$shortId $action');
          await back(tester);
          // Past the question whether to leave.
          if (byKey('leave').evaluate().isNotEmpty) await tap(tester, 'leave');
          await back(tester);
        }
        expect(store.content, isNot(contains('"rollId"')));
      });
    });
  }

  for (final language in ['en', 'vi']) {
    group('rolls in $language', () {
      setUp(() => server.language = language);

      Future<void> openRolls(WidgetTester tester) async {
        await open(tester);
        await signIn(tester);
        expect(locale(tester), language);
        await tap(tester, 'nav-rolls');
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

        expect([
          for (final sent in server.requests) (sent.method, sent.url.path),
        ], contains(('GET', '/api/film-rolls')));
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

      testWidgets('says Expires soon only of a roll that can be shot', (
        tester,
      ) async {
        tester.view.physicalSize = const Size(800, 6000);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.reset);
        Map<String, Object?> expiring(
          String shortId,
          String status, [
          int month = 6,
        ]) => roll(shortId, {
          'status': status,
          'expiryYear': 2026,
          'expiryMonth': month,
        });
        server.rolls = [
          expiring('STOCK0', 'inStock'),
          expiring('LOADED', 'loaded'),
          expiring('EXPOSE', 'exposed'),
          expiring('SENT01', 'sentToLab'),
          expiring('DONE00', 'developed'),
          expiring('GONE00', 'discarded'),
          expiring('OLD000', 'discarded', 5),
        ];
        await openRolls(tester);
        await tester.ensureVisible(find.byKey(const Key('tab-all')));
        await tap(tester, 'tab-all');

        const soon = Key('expiry-expiresSoon');
        for (final (shortId, shown) in [
          ('STOCK0', true),
          ('LOADED', true),
          ('EXPOSE', false),
          ('SENT01', false),
          ('DONE00', false),
          ('GONE00', false),
        ]) {
          expect(row(shortId), findsOneWidget, reason: shortId);
          final matcher = shown ? findsOneWidget : findsNothing;
          expect(
            within(row(shortId), 'expiry-expiresSoon'),
            matcher,
            reason: shortId,
          );
          await tap(tester, 'roll-id-$shortId');
          expect(find.byKey(soon), matcher, reason: '$shortId details');
          expect(find.byKey(const Key('field-expiry')), findsOneWidget);
          await tester.tap(find.byType(BackButton));
          await tester.pumpAndSettle();
        }
        expect(within(row('OLD000'), 'expiry-expired'), findsOneWidget);

        server.online = false;
        await tap(tester, 'roll-id-STOCK0');
        await tap(tester, 'action-discard');
        await tester.enterText(find.byKey(const Key('reason')), 'Fogged');
        await tap(tester, 'save');
        expect(find.byKey(soon), findsNothing);
        await tester.tap(find.byType(BackButton));
        await tester.pumpAndSettle();
        expect(within(row('STOCK0'), 'expiry-expiresSoon'), findsNothing);
      });

      testWidgets('opens the film stock of a roll, archived too', (
        tester,
      ) async {
        server.rolls = [
          roll('AAAAA1', {'filmStockId': 'stock-old'}),
        ];
        server.otherStocks = {
          'stock-old': stock('stock-old', 'Old', {'status': 'archived'}),
        };
        await openRolls(tester);
        await tap(tester, 'roll-id-AAAAA1');
        await tap(tester, 'field-filmStock');

        expect(find.byKey(const Key('stock-details')), findsOneWidget);
        expect(find.byKey(const Key('stock-archived')), findsOneWidget);
        expect(server.requests.last.url.path, '/api/film-stocks/stock-old');
      });

      testWidgets('shows what a roll records and leaves out the rest', (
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
        await tester.ensureVisible(find.byKey(const Key('tab-developed')));
        await tap(tester, 'tab-developed');
        await tester.tap(row('AAAAA1'));
        await tester.pumpAndSettle();

        Finder field(String name) => find.byKey(Key('field-$name'));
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
        }
        for (final name in [
          'shootingIso',
          'developedDate',
          'expiry',
          'unloadedDate',
          'lenses',
          'scanDate',
        ]) {
          expect(field(name), findsNothing, reason: name);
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
          await tester.ensureVisible(find.byKey(Key('tab-$tab')));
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
        await tap(tester, 'nav-rolls');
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

  for (final language in ['en', 'vi']) {
    group('home in $language', () {
      setUp(() => server.language = language);
      final text = lookupAppLocalizations(Locale(language));

      Future<void> openHome(WidgetTester tester) async {
        tester.view.physicalSize = const Size(800, 1200);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.reset);
        await open(tester);
        await signIn(tester);
        expect(locale(tester), language);
      }

      Finder home(String shortId) => find.byKey(Key('home-roll-id-$shortId'));

      testWidgets('shows what is in each camera', (tester) async {
        server.rolls = [
          roll('LOADED', {
            'status': 'loaded',
            'loading': loading('Mamiya 7'),
            'shootingIso': 800,
          }),
          roll('BARE00', {'status': 'loaded'}),
          roll('AAAAA1'),
        ];
        await openHome(tester);

        for (final value in ['Mamiya 7', 'Kodak Portra 400', 'LOADED', '800']) {
          expect(shows(home('LOADED'), value), findsOneWidget, reason: value);
        }
        expect(shows(home('BARE00'), text.cameraNotRecorded), findsOneWidget);
        expect(
          shows(home('BARE00'), text.shootingIsoNotRecorded),
          findsOneWidget,
        );
        expect(home('AAAAA1'), findsNothing);

        await tap(tester, 'home-roll-id-LOADED');
        expect(find.byKey(const Key('roll-details')), findsOneWidget);
      });

      testWidgets('shows where a roll is being developed and for how long', (
        tester,
      ) async {
        Map<String, Object?> sent(String? date, [String? lab]) => {
          'status': 'sentToLab',
          'submissionDate': date,
          'developmentLabName': lab,
        };
        server.rolls = [
          roll('WEEK00', sent('2026-06-23', 'Corner Lab')),
          roll('TODAY0', sent('2026-06-30')),
          roll('UNSENT', sent(null)),
          roll('FUTURE', sent('2026-07-01')),
        ];
        await openHome(tester);

        expect(shows(home('WEEK00'), 'Corner Lab'), findsOneWidget);
        expect(shows(home('TODAY0'), text.labNotRecorded), findsOneWidget);
        for (final (shortId, days) in [
          ('WEEK00', 7),
          ('TODAY0', 0),
          ('UNSENT', null),
          ('FUTURE', null),
        ]) {
          expect(
            find.descendant(
              of: home(shortId),
              matching: find.byKey(const Key('days-at-lab')),
            ),
            days == null ? findsNothing : findsOneWidget,
            reason: shortId,
          );
          if (days != null) {
            expect(shows(home(shortId), text.daysAtLab(days)), findsOneWidget);
          }
        }
        expect(
          shows(home('UNSENT'), text.submissionDateNotRecorded),
          findsOneWidget,
        );
      });

      testWidgets('groups film expiring soon and opens its rolls', (
        tester,
      ) async {
        Map<String, Object?> expiring(int? month, [String format = '120']) => {
          'expiryYear': 2026,
          'expiryMonth': month,
          'format': format,
        };
        server.rolls = [
          roll('SEP026', expiring(9)),
          roll('AUG026', expiring(8)),
          roll('SHEET0', expiring(7, 'sheet')),
          roll('MAY026', expiring(5)),
          roll('OCT026', expiring(10)),
          roll('YEAR26', expiring(null)),
          roll('LOADED', {...expiring(7), 'status': 'loaded'}),
        ];
        await openHome(tester);

        Finder group(String format) =>
            find.byKey(Key('expiring-stock-portra-$format'));
        expect(
          shows(group('120'), text.expiringGroup(2, '08/2026')),
          findsOneWidget,
        );
        expect(
          shows(group('sheet'), text.expiringGroup(1, '07/2026')),
          findsOneWidget,
        );

        await tap(tester, 'expiring-stock-portra-120');
        expect(row('AUG026'), findsOneWidget);
        expect(row('SEP026'), findsOneWidget);
        for (final other in ['SHEET0', 'MAY026', 'OCT026', 'LOADED']) {
          expect(row(other), findsNothing, reason: other);
        }
      });

      testWidgets('counts rolls by status and opens the matching tab', (
        tester,
      ) async {
        server.rolls = [
          roll('STOCK1'),
          roll('STOCK2'),
          roll('EXPOSE', {'status': 'exposed'}),
          roll('DONE00', {'status': 'developed'}),
          roll('GONE00', {'status': 'discarded'}),
        ];
        await openHome(tester);

        for (final (status, value) in [
          ('inStock', '2'),
          ('loaded', '0'),
          ('exposed', '1'),
          ('sentToLab', '0'),
          ('developed', '1'),
        ]) {
          expect(
            shows(find.byKey(Key('home-count-$status')), value),
            findsOneWidget,
            reason: status,
          );
        }
        expect(find.byKey(const Key('home-count-discarded')), findsNothing);

        // A search left on the list must not filter what a count opens.
        await tap(tester, 'nav-rolls');
        await search(tester, 'nothing like it');
        for (final (status, shortId) in [
          ('developed', 'DONE00'),
          ('exposed', 'EXPOSE'),
          ('inStock', 'STOCK1'),
        ]) {
          await tap(tester, 'nav-home');
          await tap(tester, 'home-count-$status');
          expect(row(shortId), findsOneWidget, reason: status);
        }
      });

      testWidgets('tells a photographer without a camera to add one', (
        tester,
      ) async {
        final notice = find.byKey(const Key('no-camera'));
        server.cameras = [
          camera('camera-9', 'Sold', {'ownership': 'previouslyOwned'}),
        ];
        await openHome(tester);
        expect(notice, findsOneWidget);

        server.cameras = [camera('camera-1', 'Mamiya 7')];
        await pull(tester, 'home');
        expect(notice, findsNothing);
      });

      testWidgets('shows the rolls before the cameras are read', (
        tester,
      ) async {
        server.heldCameras = Completer();
        server.cameras = [];
        server.rolls = [roll('AAAAA1')];
        await openHome(tester);
        expect(find.byKey(const Key('home-count-inStock')), findsOneWidget);

        await pull(tester, 'home');
        expect(find.byType(RefreshProgressIndicator), findsNothing);

        server.heldCameras!.complete();
        await tester.pumpAndSettle();
        expect(find.byKey(const Key('no-camera')), findsOneWidget);
      });

      testWidgets('ignores a camera read that a later one overtook', (
        tester,
      ) async {
        final first = server.heldCameras = Completer();
        server.cameras = [];
        await openHome(tester);

        server.heldCameras = null;
        server.cameras = [camera('camera-1', 'Mamiya 7')];
        await pull(tester, 'home');
        first.complete();
        await tester.pumpAndSettle();
        expect(find.byKey(const Key('no-camera')), findsNothing);
      });

      testWidgets('does not say there is no camera when unread', (
        tester,
      ) async {
        server.camerasFail = true;
        server.rolls = [roll('AAAAA1')];
        await openHome(tester);

        expect(find.byKey(const Key('home-count-inStock')), findsOneWidget);
        expect(find.byKey(const Key('no-camera')), findsNothing);
      });

      testWidgets('tells failed and empty apart', (tester) async {
        server.rollsFail = true;
        await openHome(tester);
        expect(find.byKey(const Key('rolls-failed')), findsOneWidget);
        expect(find.byKey(const Key('home-empty')), findsNothing);

        server.rollsFail = false;
        await tap(tester, 'retry');
        expect(find.byKey(const Key('home-empty')), findsOneWidget);

        server.rolls = [roll('AAAAA1')];
        await pull(tester, 'home');
        expect(find.byKey(const Key('home-empty')), findsNothing);
      });
    });
  }

  for (final language in ['en', 'vi']) {
    group('actions in $language', () {
      setUp(() => server.language = language);
      final text = lookupAppLocalizations(Locale(language));

      Finder byKey(String key) => find.byKey(Key(key));

      /// The details of the one roll the server has.
      Future<void> openDetails(WidgetTester tester) async {
        tester.view.physicalSize = const Size(800, 2400);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.reset);
        await open(tester);
        await signIn(tester);
        expect(locale(tester), language);
        await tap(tester, 'nav-rolls');
        await tester.ensureVisible(byKey('tab-all'));
        await tap(tester, 'tab-all');
        await tap(tester, 'roll-id-AAAAA1');
      }

      Future<void> openLoad(WidgetTester tester) async {
        await openDetails(tester);
        await tap(tester, 'action-load');
      }

      bool canSave(WidgetTester tester) =>
          tester.widget<FilledButton>(byKey('save')).onPressed != null;

      bool marked(WidgetTester tester, String key) =>
          tester
              .widget<InputDecorator>(
                find.descendant(
                  of: byKey(key),
                  matching: find.byType(InputDecorator),
                ),
              )
              .decoration
              .errorText !=
          null;

      Future<void> enter(WidgetTester tester, String key, String value) async {
        await tester.enterText(byKey(key), value);
        await tester.pumpAndSettle();
      }

      testWidgets('offers only the actions that the status allows', (
        tester,
      ) async {
        for (final (status, offered) in [
          ('inStock', ['load', 'discard']),
          ('loaded', ['unload', 'discard']),
          ('exposed', ['sendToLab', 'markDeveloped', 'discard']),
          ('sentToLab', ['markDeveloped', 'addScan', 'discard']),
          ('developed', ['addScan', 'discard']),
          ('discarded', ['returnToStock']),
        ]) {
          server.rolls = [
            roll('AAAAA1', {'status': status}),
          ];
          FlutterSecureStorage.setMockInitialValues({});
          await openDetails(tester);
          for (final action in [
            'load',
            'unload',
            'sendToLab',
            'markDeveloped',
            'addScan',
            'discard',
            'returnToStock',
          ]) {
            expect(
              byKey('action-$action'),
              offered.contains(action) ? findsOneWidget : findsNothing,
              reason: '$status $action',
            );
          }
        }
      });

      testWidgets('adds a scan and keeps the status', (tester) async {
        // Tall enough for every choice of each menu to be on screen.
        tester.view.physicalSize = const Size(800, 2400);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.reset);
        server.rolls = [
          roll('AAAAA1', {'status': 'developed'}),
        ];
        server.labs = [
          lab('lab-1', 'Film Lab', {
            'scanners': [
              {'id': 'noritsu', 'name': 'Noritsu', 'status': 'active'},
            ],
            'defaultScannerId': 'noritsu',
          }),
        ];
        server.scanners = [
          {'id': 'epson', 'name': 'Epson', 'status': 'active'},
          {'id': 'noritsu', 'name': 'Noritsu', 'status': 'active'},
          {'id': 'gone', 'name': 'Gone', 'status': 'archived'},
        ];
        await openDetails(tester);
        await tap(tester, 'action-addScan');
        await tap(tester, 'method');
        await tap(tester, 'method-scanner');
        await tap(tester, 'scannedBy');
        await tap(tester, 'by-lab');
        await tap(tester, 'labId');
        await tap(tester, 'lab-lab-1');
        await tap(tester, 'scannerId');
        expect(byKey('scanner-gone'), findsNothing);
        await tap(tester, 'scanner-noritsu');
        // A camera scan has no scanner model.
        await tap(tester, 'method');
        await tap(tester, 'method-camera');
        expect(byKey('scanner-not-saved'), findsOneWidget);
        await tap(tester, 'method');
        await tap(tester, 'method-scanner');
        await tap(tester, 'save');

        final sent = server.actions.single['scan'] as Map;
        expect(sent['id'], matches(_uuid));
        expect(
          (sent['method'], sent['labId'], sent['selfScanned']),
          ('scanner', 'lab-1', false),
        );
        expect(sent['scannerId'], 'noritsu');
        expect(server.rolls.single['status'], 'developed');
        expect(byKey('save'), findsNothing);
      });

      testWidgets('loads a roll into a camera chosen from the usable ones', (
        tester,
      ) async {
        server.rolls = [
          roll('AAAAA1', {'shootingIso': 400}),
          roll('BUSY00', {
            'status': 'loaded',
            'loading': {...loading('Busy'), 'cameraId': 'busy'},
          }),
        ];
        server.cameras = [
          camera('busy', 'Busy', {'favorite': true}),
          camera('sold', 'Sold', {'ownership': 'previouslyOwned'}),
          camera('small', 'Small', {'format': '35mm'}),
          camera('plain', 'Plain'),
          camera('loved', 'Loved', {'favorite': true}),
        ];
        await openLoad(tester);

        final tiles = tester
            .widgetList<RadioListTile<String>>(
              find.byType(RadioListTile<String>),
            )
            .toList();
        expect(
          [for (final tile in tiles) (tile.value, tile.enabled)],
          [('loved', true), ('plain', true), ('busy', false), ('sold', false)],
        );
        // The reason: the roll in the camera, or that it is no longer owned.
        expect(shows(byKey('camera-busy'), 'Kodak Portra 400'), findsOneWidget);
        expect(within(byKey('camera-sold'), 'not-owned'), findsOneWidget);
        expect(
          shows(byKey('loadedDate'), formatDate('2026-06-30', language)),
          findsOneWidget,
        );

        await tap(tester, 'save');
        expect(server.actions, isEmpty, reason: 'no camera chosen');

        await tap(tester, 'camera-loved');
        await enter(tester, 'shootingIso', '800');
        await tap(tester, 'save');

        final sent = server.actions.single;
        expect(sent.remove('sessionId'), matches(_uuid));
        expect(sent, {
          'action': 'load',
          'expectedVersion': 1,
          'cameraId': 'loved',
          'loadedDate': '2026-06-30',
          'shootingIso': 800,
        });
        // Back on the details, which show the new state.
        expect(byKey('action-unload'), findsOneWidget);
      });

      const interchangeable = {
        'lensType': 'interchangeable',
        'mountId': 'mount-m',
      };

      List<String> listedLenses(WidgetTester tester) => [
        for (final tile in tester.widgetList<CheckboxListTile>(
          find.byType(CheckboxListTile),
        ))
          (tile.key! as ValueKey<String>).value,
      ];

      testWidgets('records the chosen lenses, same mount first', (
        tester,
      ) async {
        server.rolls = [roll('AAAAA1')];
        server.cameras = [camera('camera-1', 'M', interchangeable)];
        server.lenses = [
          lens('plain'),
          lens('other', {'mountId': 'mount-f', 'favorite': true}),
          lens('sold', {'ownership': 'previouslyOwned'}),
          lens('loved', {'favorite': true}),
        ];
        await openLoad(tester);
        await tap(tester, 'camera-camera-1');
        expect(listedLenses(tester), ['lens-loved', 'lens-plain']);

        await tap(tester, 'other-mounts');
        expect(listedLenses(tester), [
          'lens-loved',
          'lens-plain',
          'lens-other',
        ]);
        await tap(tester, 'lens-other');
        await tap(tester, 'lens-loved');
        // A chosen lens of another mount stays listed.
        await tap(tester, 'other-mounts');
        expect(listedLenses(tester), contains('lens-other'));
        await tap(tester, 'save');

        expect(server.actions.single['lensIds'], ['other', 'loved']);
        expect(byKey('action-unload'), findsOneWidget);
      });

      testWidgets('offers no lens for a fixed camera and drops choices', (
        tester,
      ) async {
        server.rolls = [roll('AAAAA1')];
        server.cameras = [
          camera('camera-1', 'M', interchangeable),
          camera('camera-2', 'Fixed', {'lensType': 'fixed'}),
          camera('camera-3', 'Unknown', {'lensType': 'interchangeable'}),
        ];
        server.lenses = [lens('plain')];
        await openLoad(tester);
        await tap(tester, 'camera-camera-1');
        await tap(tester, 'lens-plain');
        await tap(tester, 'camera-camera-2');
        expect(listedLenses(tester), isEmpty);
        // An unknown mount lists every owned lens, none chosen.
        await tap(tester, 'camera-camera-3');
        expect(listedLenses(tester), ['lens-plain']);
        await tap(tester, 'save');

        expect(server.actions.single, isNot(contains('lensIds')));
      });

      testWidgets('keeps the lenses of a failed or refused save', (
        tester,
      ) async {
        server.rolls = [roll('AAAAA1')];
        server.cameras = [camera('camera-1', 'M', interchangeable)];
        server.lenses = [lens('plain')];
        server.lensesFail = true;
        await openLoad(tester);
        await tap(tester, 'camera-camera-1');
        server.lensesFail = false;
        await tap(tester, 'retry');
        await tap(tester, 'lens-plain');
        server.refusal = http.Response(
          '{"code":"INVALID_INPUT","fields":{"lensIds":"Choose."}}',
          400,
        );
        await tap(tester, 'save');
        expect(byKey('lensIds-error'), findsOneWidget);

        server.loseNext = true;
        await tap(tester, 'save');
        await pull(tester, 'roll-details');

        expect(server.actions.map((sent) => sent['lensIds']), [
          ['plain'],
          ['plain'],
          ['plain'],
        ]);
        expect(byKey('action-unload'), findsOneWidget);
      });

      String value(WidgetTester tester, String key) => tester
          .widget<EditableText>(
            find.descendant(
              of: byKey(key),
              matching: find.byType(EditableText),
            ),
          )
          .controller
          .text;

      Map<String, Object?> loaded() =>
          roll('AAAAA1', {'status': 'loaded', 'loading': loading('Mamiya 7')});

      testWidgets('unloads with the date, frames and notes', (tester) async {
        server.rolls = [loaded()];
        await openDetails(tester);
        await tap(tester, 'action-unload');

        await enter(tester, 'exposedFrames', '1000');
        await tap(tester, 'save');
        expect(server.actions, isEmpty, reason: 'out of range');

        await enter(tester, 'exposedFrames', '10');
        await enter(tester, 'shootingNotes', ' Harbor at dusk ');
        await tap(tester, 'unloadedDate');
        await tester.tap(find.text('OK'));
        await tester.pumpAndSettle();
        await tap(tester, 'save');

        expect(server.actions.single, {
          'action': 'unload',
          'expectedVersion': 1,
          'unloadedDate': '2026-06-30',
          'exposedFrames': 10,
          'shootingNotes': 'Harbor at dusk',
        });
        expect(shows(byKey('field-exposedFrames'), '10'), findsOneWidget);
        expect(byKey('action-unload'), findsNothing);
      });

      testWidgets('discards a loaded roll with a reason and today', (
        tester,
      ) async {
        server.rolls = [loaded()];
        await openDetails(tester);
        expect(
          shows(byKey('action-discard'), text.discardRoll),
          findsOneWidget,
        );
        await tap(tester, 'action-discard');
        expect(shows(byKey('save'), text.saveDiscard), findsOneWidget);
        expect(shows(byKey('reason'), text.discardReason), findsOneWidget);
        await enter(tester, 'reason', '  ');
        await tap(tester, 'save');
        expect(server.actions, isEmpty, reason: 'no reason');
        expect(shows(byKey('reason'), text.enterReason), findsOneWidget);

        await enter(tester, 'reason', ' Fogged ');
        await tap(tester, 'save');

        expect(server.actions.single, {
          'action': 'discard',
          'expectedVersion': 1,
          'reason': 'Fogged',
          'unloadedDate': '2026-06-30',
        });
        expect(find.text(text.rollDiscarded), findsOneWidget);
        expect(byKey('action-returnToStock'), findsOneWidget);
      });

      testWidgets('discards an unloaded roll without a date', (tester) async {
        server.rolls = [roll('AAAAA1')];
        await openDetails(tester);
        await tap(tester, 'action-discard');
        await enter(tester, 'reason', 'Damaged');
        await tap(tester, 'save');

        expect(server.actions.single, {
          'action': 'discard',
          'expectedVersion': 1,
          'reason': 'Damaged',
        });
      });

      testWidgets('asks to shorten a reason that the notes leave no room for', (
        tester,
      ) async {
        server.rolls = [roll('AAAAA1')];
        await openDetails(tester);
        await tap(tester, 'action-discard');
        await enter(tester, 'reason', 'Damaged');
        server.refusal = http.Response(
          '{"code":"INVALID_INPUT","fields":{"reason":"Too long."}}',
          400,
        );
        await tap(tester, 'save');

        expect(shows(byKey('reason'), text.reasonTooLong), findsOneWidget);
      });

      testWidgets('returns a discarded roll to stock', (tester) async {
        server.rolls = [
          roll('AAAAA1', {'status': 'discarded'}),
        ];
        await openDetails(tester);
        expect(
          shows(byKey('action-returnToStock'), text.returnToStock),
          findsOneWidget,
        );
        await tap(tester, 'action-returnToStock');
        expect(shows(byKey('save'), text.returnToStock), findsOneWidget);
        await tap(tester, 'save');

        expect(server.actions.single, {
          'action': 'returnToStock',
          'expectedVersion': 1,
        });
        expect(find.text(text.rollReturned), findsOneWidget);
        expect(byKey('action-load'), findsOneWidget);
      });

      Future<void> openDiscard(WidgetTester tester) async {
        server.rolls = [roll('AAAAA1')];
        await openDetails(tester);
        await tap(tester, 'action-discard');
        await enter(tester, 'reason', 'Fogged');
      }

      testWidgets('says that the roll changed and keeps the entries', (
        tester,
      ) async {
        server.rolls = [roll('AAAAA1')];
        await openLoad(tester);
        await tap(tester, 'camera-camera-1');
        await enter(tester, 'shootingIso', '800');
        server.rolls = [
          roll('AAAAA1', {'version': 2}),
        ];
        await tap(tester, 'save');

        expect(byKey('failure-changed'), findsOneWidget);
        expect(value(tester, 'shootingIso'), '800');

        await tap(tester, 'save');
        expect(server.actions.last['expectedVersion'], 2);
        expect(byKey('action-unload'), findsOneWidget);
      });

      testWidgets('does not save over a roll that no longer allows it', (
        tester,
      ) async {
        server.rolls = [roll('AAAAA1')];
        await openLoad(tester);
        await tap(tester, 'camera-camera-1');
        server.rolls = [
          roll('AAAAA1', {'status': 'discarded', 'version': 2}),
        ];
        await tap(tester, 'save');

        expect(byKey('failure-changed'), findsOneWidget);
        expect(canSave(tester), isFalse);
      });

      testWidgets('shows what the server refuses', (tester) async {
        server.rolls = [roll('AAAAA1')];
        await openLoad(tester);
        await tap(tester, 'camera-camera-1');
        server.refusal = http.Response('{"code":"CAMERA_IN_USE"}', 409);
        await tap(tester, 'save');
        expect(byKey('failure-cameraInUse'), findsOneWidget);

        server.refusal = http.Response(
          '{"code":"INVALID_INPUT","fields":{"loadedDate":"Too late."}}',
          400,
        );
        await tap(tester, 'save');
        expect(byKey('failure-invalid'), findsOneWidget);
        expect(marked(tester, 'loadedDate'), isTrue);
      });

      testWidgets('sends again after the server refused a field', (
        tester,
      ) async {
        Future<void> refuse(String field) async {
          server.refusal = http.Response(
            '{"code":"INVALID_INPUT","fields":{"$field":"No."}}',
            400,
          );
          await tap(tester, 'save');
          expect(byKey('failure-invalid'), findsOneWidget, reason: field);
        }

        server.rolls = [roll('AAAAA1')];
        await openLoad(tester);
        await tap(tester, 'camera-camera-1');
        await refuse('cameraId');
        await refuse('shootingIso');
        await tap(tester, 'save');
        expect(server.actions, hasLength(3));
        expect(byKey('action-unload'), findsOneWidget);

        await tap(tester, 'action-unload');
        await refuse('exposedFrames');
        await refuse('shootingNotes');
        await enter(tester, 'shootingNotes', 'Corrected');
        await tap(tester, 'save');
        expect(server.actions.last['shootingNotes'], 'Corrected');
        expect(byKey('action-unload'), findsNothing);
      });

      testWidgets('shows any other coded refusal as one', (tester) async {
        await openDiscard(tester);
        for (final (status, body, problem) in [
          (403, '{"code":"FORBIDDEN"}', 'forbidden'),
          (429, '{"code":"TOO_MANY_REQUESTS"}', 'refused'),
        ]) {
          server.refusal = http.Response(body, status);
          await tap(tester, 'save');
          expect(byKey('failure-$problem'), findsOneWidget, reason: body);
        }
      });

      testWidgets('asks to confirm the back of a camera', (tester) async {
        server.rolls = [roll('AAAAA1')];
        server.cameras = [
          camera('backs', 'RB67', {'format': 'perBack'}),
        ];
        await openLoad(tester);
        await tap(tester, 'camera-backs');
        await tap(tester, 'save');
        expect(server.actions, isEmpty);

        await tap(tester, 'back-confirmed');
        await tap(tester, 'save');
        expect(server.actions.single['cameraId'], 'backs');
      });

      Future<void> choose(WidgetTester tester, String key, String item) async {
        await tap(tester, key);
        await tester.tap(byKey(item).last);
        await tester.pumpAndSettle();
      }

      /// Picks today, which the fixed clock puts at 2026-06-30.
      Future<void> pickToday(WidgetTester tester, String key) async {
        await tap(tester, key);
        await tester.tap(find.text('OK'));
        await tester.pumpAndSettle();
      }

      Future<void> openAction(
        WidgetTester tester,
        String action, [
        Map<String, Object?> fields = const {'status': 'exposed'},
      ]) async {
        server.rolls = [roll('AAAAA1', fields)];
        await openDetails(tester);
        await tap(tester, 'action-$action');
      }

      testWidgets('sends an exposed roll to a lab', (tester) async {
        await openAction(tester, 'sendToLab');

        await choose(tester, 'developmentBy', 'by-lab');
        await tap(tester, 'save');
        expect(server.actions, isEmpty, reason: 'no lab chosen');

        await choose(tester, 'developmentLabId', 'lab-lab-1');
        await pickToday(tester, 'submissionDate');
        await choose(tester, 'process', 'process-C-41');
        await choose(tester, 'pushPull', 'stops-1');
        await enter(tester, 'processingNotes', ' No cut ');
        // Not developed yet, so there is nothing to record about that.
        expect(byKey('developedDate'), findsNothing);
        expect(byKey('costAmount'), findsNothing);
        await tap(tester, 'save');

        expect(server.actions.single, {
          'action': 'sendToLab',
          'expectedVersion': 1,
          'developmentLabId': 'lab-1',
          'selfDeveloped': false,
          'submissionDate': '2026-06-30',
          'process': 'C-41',
          'pushPull': 1,
          'negativeCode': null,
          'processingNotes': 'No cut',
          'developedDate': null,
          'processingCost': null,
        });
        expect(byKey('action-markDeveloped'), findsOneWidget);
        expect(byKey('action-sendToLab'), findsNothing);
      });

      testWidgets('marks a roll developed by oneself from Exposed', (
        tester,
      ) async {
        await openAction(tester, 'markDeveloped');
        await choose(tester, 'developmentBy', 'by-self');
        // Neither is needed for self-development, and neither is filled.
        expect(byKey('submissionDate'), findsNothing);
        expect(byKey('negativeCode'), findsNothing);
        expect(byKey('developmentLabId'), findsNothing);
        await pickToday(tester, 'developedDate');

        await enter(tester, 'costAmount', '12,5');
        await tap(tester, 'save');
        await enter(tester, 'costAmount', '12.5');
        await tap(tester, 'save');
        expect(server.actions, isEmpty, reason: 'no currency');
        await enter(tester, 'costCurrency', 'usd');
        await tap(tester, 'save');

        final sent = server.actions.single;
        expect(sent['action'], 'markDeveloped');
        expect(sent['selfDeveloped'], true);
        expect(sent['developmentLabId'], null);
        expect(sent['developedDate'], '2026-06-30');
        expect(sent['processingCost'], {'amount': '12.5', 'currency': 'USD'});
        expect(byKey('action-markDeveloped'), findsNothing);
      });

      /// A roll at a lab, with every processing field that precedes its return.
      Map<String, Object?> atLab([Map<String, Object?> fields = const {}]) => {
        'status': 'sentToLab',
        'developmentLabId': 'lab-1',
        'developmentLabName': 'Film Lab',
        'submissionDate': '2026-06-01',
        'negativeCode': 'N-7',
        'process': 'C-41',
        'pushPull': -1,
        'processingNotes': 'No cut',
        ...fields,
      };

      testWidgets('marks a roll at a lab developed and keeps its record', (
        tester,
      ) async {
        await openAction(tester, 'markDeveloped', atLab());
        await tap(tester, 'save');

        expect(server.actions.single, {
          'action': 'markDeveloped',
          'expectedVersion': 1,
          'developmentLabId': 'lab-1',
          'selfDeveloped': false,
          'submissionDate': '2026-06-01',
          'process': 'C-41',
          'pushPull': -1,
          'negativeCode': 'N-7',
          'processingNotes': 'No cut',
          'developedDate': null,
          'processingCost': null,
        });
      });

      testWidgets('keeps filled fields when Development by changes', (
        tester,
      ) async {
        await openAction(tester, 'markDeveloped', atLab());
        await choose(tester, 'developmentBy', 'by-self');
        expect(byKey('submissionDate'), findsOneWidget);
        expect(value(tester, 'negativeCode'), 'N-7');
        await tap(tester, 'save');

        final sent = server.actions.single;
        expect(sent['submissionDate'], '2026-06-01');
        expect(sent['negativeCode'], 'N-7');
      });

      testWidgets('offers labs by the web rules', (tester) async {
        server.labs = [
          lab('own', 'Attic', {'scope': 'personal'}),
          lab('shelved', 'Basement', {
            'scope': 'personal',
            'status': 'archived',
          }),
          lab('closed', 'Closed', {'operatingStatus': 'permanentlyClosed'}),
          lab('loved', 'Zoom', {'favorite': true}),
          lab('lab-1', 'Acme', {
            'developmentProcesses': ['E-6'],
            'pushPull': 'no',
          }),
        ];
        await openAction(tester, 'sendToLab');
        await choose(tester, 'developmentBy', 'by-lab');

        List<String?> offered() => [
          for (final item
              in tester
                  .widget<DropdownButton<String>>(
                    find.descendant(
                      of: byKey('developmentLabId'),
                      matching: find.byType(DropdownButton<String>),
                    ),
                  )
                  .items!)
            item.value,
        ];

        expect(offered(), ['loved', 'lab-1', 'closed', 'own']);
        await choose(tester, 'developmentLabId', 'lab-lab-1');
        await choose(tester, 'process', 'process-C-41');
        // A reference only: the unconfirmed process still saves.
        expect(byKey('not-confirmed'), findsOneWidget);
        await tap(tester, 'save');
        expect(server.actions.single['developmentLabId'], 'lab-1');
        // Labs are only read.
        expect(
          server.requests
              .where((request) => request.url.path.startsWith('/api/labs'))
              .map((request) => request.method)
              .toSet(),
          {'GET'},
        );
      });

      testWidgets('keeps the archived lab that the roll names', (tester) async {
        for (final listed in [
          // An archived personal lab is listed; an archived public one is not.
          [
            lab('gone', 'Old Lab', {'scope': 'personal', 'status': 'archived'}),
          ],
          <Map<String, Object?>>[],
        ]) {
          server.labs = listed;
          FlutterSecureStorage.setMockInitialValues({});
          await openAction(
            tester,
            'markDeveloped',
            atLab({
              'developmentLabId': 'gone',
              'developmentLabName': 'Old Lab',
            }),
          );
          await tap(tester, 'save');
          expect(server.actions.last['developmentLabId'], 'gone');
        }
      });

      testWidgets('offers a retry when the labs cannot be read', (
        tester,
      ) async {
        server.labsFail = true;
        await openAction(tester, 'sendToLab');
        await choose(tester, 'developmentBy', 'by-lab');
        await tap(tester, 'save');
        expect(server.actions, isEmpty);

        server.labsFail = false;
        await tap(tester, 'retry');
        expect(byKey('developmentLabId'), findsOneWidget);
      });

      testWidgets('shows a change made elsewhere in the untouched fields', (
        tester,
      ) async {
        await openAction(tester, 'markDeveloped', atLab());
        await enter(tester, 'processingNotes', 'Mine');
        server.rolls = [
          roll(
            'AAAAA1',
            atLab({
              'version': 2,
              'pushPull': 2,
              'process': 'E-6',
              'negativeCode': 'N-8',
              'processingNotes': 'Theirs',
            }),
          ),
        ];
        await tap(tester, 'save');
        expect(byKey('failure-changed'), findsOneWidget);
        expect(value(tester, 'negativeCode'), 'N-8');
        expect(value(tester, 'processingNotes'), 'Mine');

        await tap(tester, 'save');
        final sent = server.actions.last;
        expect(sent['expectedVersion'], 2);
        expect(sent['pushPull'], 2);
        expect(sent['process'], 'E-6');
        expect(sent['processingNotes'], 'Mine');
      });

      testWidgets('marks a developed date that the server refuses', (
        tester,
      ) async {
        await openAction(tester, 'markDeveloped', atLab());
        server.refusal = http.Response(
          '{"code":"INVALID_INPUT","fields":{"developedDate":"Too early."}}',
          400,
        );
        await tap(tester, 'save');

        expect(byKey('failure-invalid'), findsOneWidget);
        expect(marked(tester, 'developedDate'), isTrue);
      });

      testWidgets('shows the shooting ISO beside push/pull', (tester) async {
        await openAction(tester, 'sendToLab', {
          'status': 'exposed',
          'shootingIso': 1600,
        });

        expect(shows(byKey('pushPull'), '1600'), findsOneWidget);
      });

      testWidgets('tells same-named labs apart by where they are', (
        tester,
      ) async {
        server.labs = [
          lab('north', 'Film Lab', {'city': 'Hanoi', 'country': 'VN'}),
          lab('south', 'Film Lab', {'city': 'Hue'}),
        ];
        await openAction(tester, 'sendToLab');
        await choose(tester, 'developmentBy', 'by-lab');
        await tap(tester, 'developmentLabId');

        expect(shows(byKey('lab-north'), 'Hanoi'), findsWidgets);
        expect(shows(byKey('lab-south'), 'Hue'), findsWidgets);
      });

      testWidgets(
        'marks a recorded field that sending to a lab is refused for',
        (tester) async {
          await openAction(tester, 'sendToLab', {
            'status': 'exposed',
            'developedDate': '2026-06-01',
            'processingCost': {'amount': '5', 'currency': 'USD'},
          });
          server.refusal = http.Response(
            '{"code":"INVALID_INPUT","fields":{"developedDate":"Too early."}}',
            400,
          );
          await tap(tester, 'save');

          expect(marked(tester, 'developedDate'), isTrue);
          expect(value(tester, 'costAmount'), '5');
        },
      );

      testWidgets('offers a retry when the cameras cannot be read', (
        tester,
      ) async {
        server.rolls = [roll('AAAAA1')];
        server.camerasFail = true;
        await openLoad(tester);
        expect(byKey('camera-camera-1'), findsNothing);
        expect(tester.widget<FilledButton>(byKey('save')).onPressed, isNull);
        expect(server.actions, isEmpty);

        server.camerasFail = false;
        await tap(tester, 'retry');
        expect(byKey('camera-camera-1'), findsOneWidget);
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

  for (final language in ['en', 'vi']) {
    group('adding rolls in $language', () {
      setUp(() => server.language = language);
      final text = lookupAppLocalizations(Locale(language));

      Finder byKey(String key) => find.byKey(Key(key));

      Future<void> openForm(WidgetTester tester) async {
        tester.view.physicalSize = const Size(800, 2400);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.reset);
        await open(tester);
        await signIn(tester);
        expect(locale(tester), language);
        await tap(tester, 'nav-rolls');
        await tap(tester, 'add-rolls');
      }

      Future<void> enter(WidgetTester tester, String key, String value) async {
        await tester.enterText(byKey(key), value);
        await tester.pumpAndSettle();
      }

      Future<void> choose(WidgetTester tester, String key, String item) async {
        await tap(tester, key);
        // The chosen item is also drawn in the closed field.
        await tester.tap(byKey(item).last);
        await tester.pumpAndSettle();
      }

      Future<void> chooseStock(
        WidgetTester tester, [
        String search = 'portra',
        String label = 'Kodak Portra 400',
      ]) async {
        await enter(tester, 'stock', search);
        await tester.tap(find.text(label).last);
        await tester.pumpAndSettle();
      }

      Future<void> fill(WidgetTester tester) async {
        await chooseStock(tester);
        await choose(tester, 'format', 'format-120');
      }

      testWidgets('adds identical rolls and shows their short IDs', (
        tester,
      ) async {
        await openForm(tester);
        await fill(tester);
        await enter(tester, 'quantity', '3');
        await enter(tester, 'exposureCapacity', '12');
        await enter(tester, 'expiryYear', '2027');
        await choose(tester, 'expiryMonth', 'month-3');
        await enter(tester, 'source', ' B&H ');
        await enter(tester, 'price', '12.50');
        await enter(tester, 'currency', 'usd');
        await tap(tester, 'save');

        final sent = server.adds.single;
        final ids = sent.remove('ids') as List;
        expect(ids.toSet(), hasLength(3));
        expect(ids, everyElement(matches(_uuid)));
        expect(sent, {
          'filmStockId': 'stock-portra',
          'format': '120',
          'exposureCapacity': 12,
          'expiryYear': 2027,
          'expiryMonth': 3,
          'source': 'B&H',
          'purchasePrice': {'amount': '12.50', 'currency': 'USD'},
        });
        expect(
          find.text(text.rollsAdded(3, 'Kodak Portra 400 · 120')),
          findsOneWidget,
        );
        for (final shortId in ['NEW0', 'NEW1', 'NEW2']) {
          expect(find.textContaining(shortId), findsOneWidget);
        }
        await tester.tap(find.textContaining('NEW0'));
        await tester.pumpAndSettle();
        expect(byKey('roll-details'), findsOneWidget);
      });

      testWidgets('starts at one roll and leaves the rest unrecorded', (
        tester,
      ) async {
        await openForm(tester);
        await fill(tester);
        await tap(tester, 'save');

        final sent = server.adds.single;
        expect(sent.remove('ids'), hasLength(1));
        expect(sent, {
          'filmStockId': 'stock-portra',
          'format': '120',
          'exposureCapacity': null,
          'expiryYear': null,
          'expiryMonth': null,
          'source': null,
          'purchasePrice': null,
        });
      });

      testWidgets('searches the stocks the web offers, and says where to add '
          'a missing one', (tester) async {
        server.stocks = [
          stock('stock-portra', 'Portra 400'),
          stock('stock-gold', 'Gold 200', {
            'scope': 'personal',
            'formats': ['135'],
          }),
          stock('stock-old', 'Portra 160', {'status': 'archived'}),
        ];
        await openForm(tester);
        expect(find.text(text.stockHelp), findsOneWidget);

        await enter(tester, 'stock', 'portra');
        expect(find.text('Kodak Portra 400'), findsOneWidget);
        expect(find.text('Kodak Portra 160'), findsNothing);
        expect(find.text('Kodak Gold 200 (${text.mine})'), findsNothing);

        // The only format of a stock is chosen for it.
        await chooseStock(tester, 'gold', 'Kodak Gold 200 (${text.mine})');
        await tap(tester, 'save');
        expect(server.adds.single['format'], '135');
      });

      testWidgets('takes typed text that was not chosen for no stock', (
        tester,
      ) async {
        await openForm(tester);
        await fill(tester);
        await enter(tester, 'stock', 'Kodak Portra 4');
        await tap(tester, 'save');

        expect(find.text(text.chooseStock), findsOneWidget);
        // Where to add a missing stock stays in sight under the error.
        expect(find.text(text.stockHelp), findsOneWidget);
        expect(server.adds, isEmpty);
      });

      testWidgets('retries a list of stocks that could not be read', (
        tester,
      ) async {
        server.stocksFail = true;
        await openForm(tester);
        expect(find.text(text.stocksFailed), findsOneWidget);
        await tap(tester, 'save');
        expect(server.adds, isEmpty);

        server.stocksFail = false;
        await tap(tester, 'retry');
        expect(byKey('stock'), findsOneWidget);
      });

      testWidgets('checks the format, quantity, capacity, expiry and price', (
        tester,
      ) async {
        await openForm(tester);
        await chooseStock(tester);
        await tap(tester, 'save');
        expect(find.text(text.chooseFormat), findsOneWidget);
        await choose(tester, 'format', 'format-120');

        for (final (field, value, message) in [
          ('quantity', '', text.numberBetween(1, 100)),
          ('quantity', '0', text.numberBetween(1, 100)),
          ('quantity', '101', text.numberBetween(1, 100)),
          ('exposureCapacity', '1000', text.numberBetween(1, 999)),
          ('expiryYear', '10000', text.numberBetween(1, 9999)),
          ('price', '12,50', text.amountFormat),
          ('price', '12', text.priceBoth),
          ('currency', 'us', text.currencyFormat),
        ]) {
          await enter(tester, field, value);
          await tap(tester, 'save');
          expect(find.text(message), findsWidgets, reason: '$field=$value');
          await enter(tester, field, field == 'quantity' ? '1' : '');
        }

        // A month is never saved without a year.
        await choose(tester, 'expiryMonth', 'month-3');
        await tap(tester, 'save');
        expect(find.text(text.expiryYearRequired), findsOneWidget);
        expect(server.adds, isEmpty);

        // A year on its own gets no month.
        await choose(tester, 'expiryMonth', 'month-none');
        await enter(tester, 'expiryYear', '2027');
        await tap(tester, 'save');
        expect(server.adds.single['expiryMonth'], isNull);
        expect(server.adds.single['expiryYear'], 2027);
      });

      Future<void> resume(WidgetTester tester) async {
        for (final state in [
          AppLifecycleState.inactive,
          AppLifecycleState.resumed,
        ]) {
          tester.binding.handleAppLifecycleStateChanged(state);
        }
        await tester.pumpAndSettle();
      }

      Future<void> leaveScreen(WidgetTester tester) async {
        await tester.tap(find.byType(BackButton));
        await tester.pumpAndSettle();
      }

      /// Adds [quantity] rolls with no connection, and returns to the list.
      Future<void> addOffline(WidgetTester tester, [int quantity = 2]) async {
        await openForm(tester);
        await fill(tester);
        await enter(tester, 'quantity', '$quantity');
        server.online = false;
        await tap(tester, 'save');
      }

      /// The changes kept on the phone.
      List<Map<String, dynamic>> pending() =>
          ((jsonDecode(store.content!) as Map)['pending'] as List)
              .cast<Map<String, dynamic>>();

      /// The IDs that the pending add chose.
      List<String> chosenIds() =>
          ((pending().first['body'] as Map)['ids'] as List).cast<String>();

      /// Opens the Load form of a roll, from a list on screen, and saves.
      Future<void> load(WidgetTester tester, String id) async {
        await tap(tester, 'roll-$id');
        await tap(tester, 'action-load');
        await tap(tester, 'camera-camera-1');
        await tap(tester, 'save');
        await leaveScreen(tester);
      }

      testWidgets(
        'undoes an add, and shows and holds the actions on its rolls',
        (tester) async {
          await addOffline(tester);
          await leaveScreen(tester);
          final [first, second] = chosenIds();
          await load(tester, first);
          await tap(tester, 'roll-$second');
          await tap(tester, 'action-discard');
          await tester.enterText(byKey('reason'), 'fogged');
          await tap(tester, 'save');
          await leaveScreen(tester);
          await tester.ensureVisible(byKey('tab-all'));
          await tap(tester, 'tab-all');
          await tap(tester, 'roll-$first');
          await tester.tap(byKey('undo-change').first);
          await tester.pumpAndSettle();
          for (final (action, id, entry) in [
            ('load', first, 'cameraId'),
            ('discard', second, 'reason'),
          ]) {
            for (final key in ['held-roll-$id', 'entered-$entry']) {
              expect(
                find.descendant(
                  of: byKey('dependent-$action'),
                  matching: byKey(key),
                ),
                findsOne,
              );
            }
          }
          await tap(tester, 'confirm-undo-change');
          await leaveScreen(tester);

          expect(count(tester, 'all'), '0');
          server.online = true;
          await resume(tester);
          expect(server.adds, isEmpty);
          expect(server.actions, isEmpty);
          await tap(tester, 'nav-home');
          expect(byKey('reason-earlierPending'), findsNWidgets(2));
          expect(byKey('never-added'), findsNWidgets(2));
          await tester.tap(byKey('never-added').first);
          await tester.pumpAndSettle();
          expect(byKey('roll-never-added'), findsOne);
          expect(byKey('roll-gone'), findsNothing);

          await tap(tester, 'discard-change');
          await tap(tester, 'confirm-discard-change');
          expect(byKey('roll-details'), findsNothing);
          expect(byKey('never-added'), findsOne);
        },
      );

      testWidgets('says that the roll of a discarded, refused add was never '
          'added', (tester) async {
        await addOffline(tester, 1);
        await leaveScreen(tester);
        final id = chosenIds().single;
        await load(tester, id);
        server.online = true;
        server.refusal = http.Response('{"code":"INVALID_INPUT"}', 400);
        await resume(tester);
        await tap(tester, 'nav-home');
        await tester.tap(byKey('reason-invalid'));
        await tester.pumpAndSettle();
        await tester.tap(byKey('discard-change').first);
        await tester.pumpAndSettle();
        await tap(tester, 'confirm-discard-change');

        expect(byKey('roll-never-added'), findsOne);
        expect(byKey('roll-gone'), findsNothing);
      });

      testWidgets('leaves the screen of a roll whose add is undone', (
        tester,
      ) async {
        await addOffline(tester, 1);
        await leaveScreen(tester);
        await tap(tester, 'roll-${chosenIds().single}');
        await tester.tap(byKey('undo-change'));
        await tester.pumpAndSettle();
        await tap(tester, 'confirm-undo-change');

        expect(byKey('roll-details'), findsNothing);
        expect(count(tester, 'all'), '0');
      });

      testWidgets('shows rolls added offline as pending, with no short ID', (
        tester,
      ) async {
        await addOffline(tester);

        expect(byKey('rolls-added'), findsOneWidget);
        expect(byKey('saved-on-phone'), findsOneWidget);
        expect(byKey('pending-roll'), findsNWidgets(2));
        expect(server.rolls, isEmpty);
        expect(pending(), hasLength(1));
        await leaveScreen(tester);
        expect(count(tester, 'inStock'), '2');

        // Closed and opened again, still with no connection.
        await open(tester);
        await tap(tester, 'nav-rolls');
        expect(count(tester, 'inStock'), '2');
        await tap(tester, 'roll-${chosenIds().first}');
        expect(byKey('action-load'), findsOneWidget);
      });

      testWidgets('loads a roll added offline, and sends the add first', (
        tester,
      ) async {
        await addOffline(tester, 1);
        await leaveScreen(tester);
        final id = chosenIds().single;
        await load(tester, id);
        expect(count(tester, 'loaded'), '1');
        expect(server.adds, isEmpty);

        server
          ..online = true
          ..requests.clear();
        await resume(tester);

        expect(
          [
            for (final request in server.requests)
              if (request.method == 'POST') request.url.path,
          ],
          ['/api/film-rolls', '/api/film-rolls/$id/actions'],
        );
        expect(server.adds.single['ids'], [id]);
        expect(server.actions.single['expectedVersion'], 1);
        expect(server.rolls.single['status'], 'loaded');
        expect(byKey('pending-count'), findsNothing);
        expect(count(tester, 'loaded'), '1');
      });

      testWidgets('takes a lost add whose rolls all exist for sent', (
        tester,
      ) async {
        await openForm(tester);
        await fill(tester);
        await enter(tester, 'quantity', '2');
        server.loseNextAnswer = true;
        await tap(tester, 'save');
        expect(byKey('rolls-added'), findsOneWidget);
        await resume(tester);

        expect(server.adds, hasLength(1));
        expect(server.rolls, hasLength(2));
        expect(byKey('pending-roll'), findsNothing);
        expect(byKey('roll-${server.rolls.first['id']}'), findsOneWidget);
      });

      testWidgets('sends a lost add again with the same IDs when no roll '
          'exists', (tester) async {
        await openForm(tester);
        await fill(tester);
        await enter(tester, 'quantity', '2');
        server.loseNext = true;
        await tap(tester, 'save');
        expect(byKey('pending-roll'), findsNWidgets(2));
        await resume(tester);

        expect(server.adds, hasLength(2));
        expect(server.adds.last['ids'], server.adds.first['ids']);
        expect(server.rolls, hasLength(2));
        expect(byKey('pending-roll'), findsNothing);
      });

      for (final (name, change) in <(String, void Function(FakeServer server))>[
        (
          'has other entries',
          (server) => server.rolls = [
            {...server.rolls.first, 'source': 'elsewhere'},
            server.rolls.last,
          ],
        ),
        (
          'was changed since',
          (server) => server.rolls = [
            {...server.rolls.first, 'version': 2},
            server.rolls.last,
          ],
        ),
        ('is missing', (server) => server.rolls = [server.rolls.first]),
      ]) {
        testWidgets('does not send a lost add again when a roll $name', (
          tester,
        ) async {
          await openForm(tester);
          await fill(tester);
          await enter(tester, 'quantity', '2');
          server.loseNextAnswer = true;
          await tap(tester, 'save');
          change(server);
          await resume(tester);

          expect(server.adds, hasLength(1));
          await leaveScreen(tester);
          await tap(tester, 'nav-home');
          expect(byKey('reason-unconfirmed'), findsOneWidget);
          expect(pending().single['problem'], 'unconfirmed');
          expect(byKey('pending-count'), findsNothing);
        });
      }

      testWidgets(
        'holds every roll of an add answered with a server error, and '
        'does not say after its discard that they were never added',
        (tester) async {
          await addOffline(tester);
          await leaveScreen(tester);
          final ids = chosenIds();
          server
            ..online = true
            ..refusal = http.Response('{}', 500);
          await resume(tester);
          for (final id in ids) {
            await tap(tester, 'nav-rolls');
            expect(byKey('roll-$id'), findsOneWidget);
          }
          server.refusal = http.Response('{}', 500);
          await tap(tester, 'nav-home');
          await tester.tap(byKey('reason-badAnswer'));
          await tester.pumpAndSettle();
          server.refusal = http.Response('{}', 500);
          await tap(tester, 'discard-change');
          await tap(tester, 'confirm-discard-change');

          expect(byKey('roll-details'), findsNothing);
          expect(byKey('never-added'), findsNothing);
          expect(pending(), isEmpty);
        },
      );

      testWidgets('holds the later changes of all the rolls of a refused add, '
          'and shows them before it is discarded', (tester) async {
        await addOffline(tester);
        await leaveScreen(tester);
        final [first, second] = chosenIds();
        await load(tester, first);
        await tap(tester, 'roll-$second');
        await tap(tester, 'action-discard');
        await tester.enterText(byKey('reason'), 'fogged');
        await tap(tester, 'save');
        await leaveScreen(tester);

        server
          ..online = true
          ..refusal = http.Response(
            '{"code":"INVALID_INPUT","fields":{"filmStockId":"No."}}',
            400,
          );
        await resume(tester);

        expect(server.adds, hasLength(1));
        expect(server.actions, isEmpty);
        expect(count(tester, 'all'), '0');
        await tap(tester, 'nav-home');
        expect(byKey('reason-invalid'), findsOneWidget);
        expect(byKey('reason-earlierPending'), findsNWidgets(2));

        await tester.tap(byKey('reason-invalid'));
        await tester.pumpAndSettle();
        expect(byKey('refused-filmStockId'), findsOneWidget);
        expect(byKey('entered-ids'), findsOneWidget);
        expect(byKey('roll-gone'), findsNothing);
        // The add, above the load of this roll.
        await tester.tap(byKey('discard-change').first);
        await tester.pumpAndSettle();
        expect(byKey('dependent-load'), findsOneWidget);
        expect(byKey('dependent-discard'), findsOneWidget);
        await tap(tester, 'confirm-discard-change');
        await leaveScreen(tester);

        expect(byKey('reason-invalid'), findsNothing);
        expect(byKey('reason-earlierPending'), findsNWidgets(2));
        expect(server.actions, isEmpty);
      });

      testWidgets('does not announce an add found uncertain before its save '
          'ends', (tester) async {
        await openForm(tester);
        await fill(tester);
        await enter(tester, 'quantity', '2');
        final held = server.heldAdd = Completer<void>();
        server.loseNext = true;
        await tester.tap(byKey('save'));
        await tester.pump();
        // Back in the app while the add is unanswered.
        for (final state in [
          AppLifecycleState.inactive,
          AppLifecycleState.resumed,
        ]) {
          tester.binding.handleAppLifecycleStateChanged(state);
        }
        await tester.pump();
        // One of the chosen IDs exists, so the add cannot be told apart.
        server.rolls = [
          roll('OTHER1', {'id': chosenIds().first}),
        ];
        held.complete();
        await tester.pumpAndSettle();

        expect(byKey('rolls-added'), findsNothing);
        expect(server.adds, hasLength(1));
        expect(pending().single['problem'], 'unconfirmed');
      });

      testWidgets('names a stock that a later read no longer lists', (
        tester,
      ) async {
        await openForm(tester);
        await fill(tester);
        server.stocks = [];
        await resume(tester);
        server.online = false;
        await tap(tester, 'save');

        expect(pending().single['titles'], {
          'stock-portra': 'Kodak Portra 400',
        });
        expect(pending().single['stock'], containsPair('name', 'Portra 400'));
      });

      testWidgets('shows what the server refuses and keeps the entries', (
        tester,
      ) async {
        await openForm(tester);
        await fill(tester);
        await enter(tester, 'currency', 'XXQ');
        await enter(tester, 'price', '1');
        server.refusal = http.Response(
          '{"code":"INVALID_INPUT","fields":{"purchasePrice.currency":"No."}}',
          400,
        );
        await tap(tester, 'save');

        expect(byKey('failure-invalid'), findsOneWidget);
        expect(find.text(text.invalidValue), findsOneWidget);
        expect(find.text('XXQ'), findsOneWidget);
      });

      Future<void> back(WidgetTester tester) async {
        await tester.binding.handlePopRoute();
        // Not settled: the spinner of a save in flight never does.
        await tester.pump(const Duration(seconds: 1));
      }

      /// Saves with the answer held back.
      Future<Completer<void>> saveHeld(WidgetTester tester) async {
        await openForm(tester);
        await fill(tester);
        final held = server.held = Completer<void>();
        await tester.tap(byKey('save'));
        await tester.pump();
        await back(tester);
        expect(byKey('leave'), findsOneWidget);
        return held;
      }

      testWidgets('closes the leave prompt when the save succeeds', (
        tester,
      ) async {
        final held = await saveHeld(tester);
        held.complete();
        await tester.pumpAndSettle();

        expect(byKey('leave'), findsNothing);
        expect(byKey('rolls-added'), findsOneWidget);
      });

      testWidgets('stays away when left while the save was in flight', (
        tester,
      ) async {
        final held = await saveHeld(tester);
        await tester.tap(byKey('leave'));
        await tester.pump();
        held.complete();
        await tester.pumpAndSettle();

        expect(byKey('add-rolls'), findsOneWidget);
        expect(byKey('rolls-added'), findsNothing);
        expect(server.rolls, hasLength(1));
      });

      testWidgets('keeps an add refused after the form was left', (
        tester,
      ) async {
        final held = await saveHeld(tester);
        await tester.tap(byKey('leave'));
        await tester.pump();
        server.refusal = http.Response('{"code":"INVALID_INPUT"}', 400);
        held.complete();
        await tester.pumpAndSettle();

        await tap(tester, 'nav-home');
        expect(byKey('reason-invalid'), findsOneWidget);
      });
    });
  }

  for (final language in ['en', 'vi']) {
    group('stocks in $language', () {
      setUp(() {
        server.language = language;
        server.stocks = [
          stock('stock-portra', 'Portra 400'),
          stock('stock-ektar', 'Ektar 100'),
          stock('stock-mine', 'Respooled', {'scope': 'personal'}),
          stock('stock-old', 'Old', {
            'scope': 'personal',
            'status': 'archived',
          }),
          stock('stock-gone', 'Gone', {'status': 'archived'}),
        ];
      });

      Future<void> openStocks(WidgetTester tester) async {
        await open(tester);
        await signIn(tester);
        await tap(tester, 'menu');
        await tap(tester, 'nav-stocks');
      }

      Finder item(String id) => find.byKey(Key('stock-stock-$id'));
      String tabCount(WidgetTester tester, String tab) =>
          tester.widget<Text>(find.byKey(Key('stocks-count-$tab'))).data!;

      testWidgets('puts each stock under its source, by title', (tester) async {
        await openStocks(tester);

        expect(
          [
            for (final tab in ['all', 'catalog', 'mine', 'archived'])
              tabCount(tester, tab),
          ],
          ['3', '2', '1', '1'],
        );
        expect(item('old'), findsNothing);
        expect(item('gone'), findsNothing);
        expect(
          tester.getTopLeft(item('ektar')).dy,
          lessThan(tester.getTopLeft(item('portra')).dy),
        );

        await tap(tester, 'stocks-tab-archived');
        expect(item('old'), findsOneWidget);
        expect(item('gone'), findsNothing);
      });

      testWidgets('reads again when pulled', (tester) async {
        await openStocks(tester);
        server.stocks = [stock('stock-new', 'New')];
        await pull(tester, 'stocks-all');

        expect(item('new'), findsOneWidget);
      });

      testWidgets('tells failed and empty apart', (tester) async {
        server.stocks = [];
        server.stocksFail = true;
        await openStocks(tester);
        expect(find.byKey(const Key('stocks-failed')), findsOneWidget);
        expect(find.byKey(const Key('stocks-empty')), findsNothing);

        server.stocksFail = false;
        await tap(tester, 'stocks-retry');
        expect(find.byKey(const Key('stocks-empty')), findsOneWidget);
      });

      testWidgets('searches brand, name and manufacturer', (tester) async {
        server.stocks = [
          stock('stock-portra', 'Portra 400'),
          stock('stock-nc', 'NC500', {
            'brand': 'ORWO',
            'manufacturer': 'InovisCoat GmbH',
          }),
          stock('stock-mine', 'Portra push', {'scope': 'personal'}),
        ];
        await openStocks(tester);
        Future<void> searchFor(String value) async {
          await tester.enterText(find.byKey(const Key('stocks-search')), value);
          await tester.pumpAndSettle();
        }

        await searchFor('  PORTRA   400 ');
        expect(item('portra'), findsOneWidget);
        expect(item('nc'), findsNothing);
        await searchFor('coat gmbh');
        expect(item('nc'), findsOneWidget);
        expect(item('portra'), findsNothing);
        await searchFor('orwo');
        expect(item('nc'), findsOneWidget);

        await searchFor('portra');
        expect(
          [
            for (final tab in ['all', 'catalog', 'mine', 'archived'])
              tabCount(tester, tab),
          ],
          ['2', '1', '1', '0'],
        );

        await searchFor('nothing like it');
        expect(find.byKey(const Key('stocks-none')), findsOneWidget);
        await tap(tester, 'stocks-clear');
        expect(item('nc'), findsOneWidget);
        expect(tabCount(tester, 'all'), '3');
      });

      Finder field(String name) => find.byKey(Key('field-$name'));

      testWidgets('shows what a stock records', (tester) async {
        final text = lookupAppLocalizations(Locale(language));
        server.stocks = [
          stock('stock-bare', 'Bare', {'formats': <String>[]}),
          stock('stock-full', 'Full', {
            'scope': 'personal',
            'boxIso': {'min': 320, 'max': 320, 'label': '320D'},
            'processRecommendations': [
              {'process': 'C-41', 'recommendedShootingIso': 320},
              {'process': 'ECN-2', 'recommendedShootingIso': 250},
              {'process': 'E-6', 'recommendedShootingIso': null},
            ],
            'originalStock': {
              'id': 'stock-vision',
              'brand': 'Kodak',
              'name': 'Vision3',
            },
          }),
        ];
        server.otherStocks = {
          'stock-vision': stock('stock-vision', 'Vision3', {
            'status': 'archived',
          }),
        };
        await openStocks(tester);

        await tap(tester, 'stock-stock-bare');
        for (final name in ['filmType', 'boxIso', 'processes']) {
          expect(shows(field(name), text.notSet), findsOneWidget);
        }
        expect(field('formats'), findsNothing);
        expect(field('manufacturer'), findsNothing);
        await tester.tap(find.byType(BackButton));
        await tester.pumpAndSettle();

        await tap(tester, 'stock-stock-full');
        expect(shows(field('boxIso'), '320D'), findsOneWidget);
        expect(shows(field('processes'), 'C-41 · ISO 320'), findsOneWidget);
        expect(shows(field('source'), text.mine), findsOneWidget);

        server.stockFails = true;
        await tap(tester, 'field-originalStock');
        expect(find.byKey(const Key('stock-failed')), findsOneWidget);
        server.stockFails = false;
        await tap(tester, 'stock-retry');
        expect(find.byKey(const Key('stock-archived')), findsOneWidget);
        expect(server.requests.last.url.path, '/api/film-stocks/stock-vision');
      });

      testWidgets('asks to sign in when the session has ended', (tester) async {
        await open(tester);
        await signIn(tester);
        server.alive = false;
        await tap(tester, 'menu');
        await tap(tester, 'nav-stocks');

        expect(signedOut(), findsOneWidget);
      });
    });
  }

  for (final language in ['en', 'vi']) {
    group('gear in $language', () {
      setUp(() => server.language = language);

      Future<void> openGear(WidgetTester tester) async {
        // Tall enough for every row to be built.
        tester.view.physicalSize = const Size(800, 1600);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.reset);
        await open(tester);
        await signIn(tester);
        await tap(tester, 'menu');
        await tap(tester, 'nav-gear');
      }

      testWidgets('lists cameras by brand and model, previously owned apart', (
        tester,
      ) async {
        server.rolls = [
          roll('AAAAA1', {
            'status': 'loaded',
            'loading': {...loading('Pocket'), 'cameraId': 'fixed'},
          }),
        ];
        server.cameras = [
          camera('old', 'Sold', {'ownership': 'previouslyOwned'}),
          camera('second-0001', 'Twin', {'brand': 'Zeiss'}),
          camera('second-0002', 'Twin', {'brand': 'Zeiss'}),
          camera('fixed', 'Pocket', {
            'brand': 'Canon',
            'loaded': true,
            'favorite': true,
            'serialNumber': 'C-1',
            'builtInLens': {
              'name': 'Pocket Lens',
              'apertures': <num>[],
              'focalMinMm': 40,
              'focalMaxMm': 40,
              'maxApertureWide': 1.7,
              'maxApertureTele': null,
              'serialNumber': 'L-2',
            },
          }),
        ];
        await openGear(tester);
        final text = lookupAppLocalizations(Locale(language));
        final pocket = find.byKey(const Key('camera-fixed'));

        expect(
          tester.widget<Text>(find.byKey(const Key('gear-count-cameras'))).data,
          '4',
        );
        for (final value in [
          '40 mm f/1.7',
          text.cameraSerial('C-1'),
          text.lensSerial('L-2'),
          text.favorite,
          text.loadedBadge,
          'Canon Model',
        ]) {
          expect(shows(pocket, value), findsWidgets, reason: value);
        }
        expect(
          within(find.byKey(const Key('gear-previous')), 'camera-old'),
          findsOneWidget,
        );
        expect(
          within(find.byKey(const Key('gear-owned')), 'camera-old'),
          findsNothing,
        );
        expect(
          tester.getTopLeft(pocket).dy,
          lessThan(
            tester.getTopLeft(find.byKey(const Key('camera-second-0001'))).dy,
          ),
        );
        expect(find.textContaining(text.shortIdValue('0001')), findsOneWidget);
        expect(find.textContaining(text.shortIdValue('0002')), findsOneWidget);
      });

      testWidgets('tells failed and empty apart, and refreshes', (
        tester,
      ) async {
        server.camerasFail = true;
        await openGear(tester);
        expect(find.byKey(const Key('cameras-failed')), findsOneWidget);
        expect(find.byKey(const Key('cameras-empty')), findsNothing);

        server.camerasFail = false;
        server.cameras = [];
        await tap(tester, 'cameras-retry');
        expect(find.byKey(const Key('cameras-empty')), findsOneWidget);

        server.cameras = [camera('camera-1', 'Mamiya 7')];
        await pull(tester, 'cameras');
        expect(find.byKey(const Key('camera-camera-1')), findsOneWidget);
      });

      testWidgets('asks to sign in when the session has ended', (tester) async {
        await open(tester);
        await signIn(tester);
        server.alive = false;
        await tap(tester, 'menu');
        await tap(tester, 'nav-gear');
        expect(find.byKey(const Key('nav-gear')), findsNothing);
      });

      testWidgets('lists lenses by the same rules', (tester) async {
        server.lenses = [
          lens('old', {'ownership': 'previouslyOwned'}),
          lens('zoom', {
            'brand': 'Zeiss',
            'favorite': true,
            'serialNumber': 'S-9',
            'mountName': 'Leica M',
            'focalMinMm': 35,
            'focalMaxMm': 70,
            'maxApertureWide': 3.5,
            'maxApertureTele': 4.5,
          }),
          lens('plain', {'brand': 'Canon', 'mountName': null}),
        ];
        await openGear(tester);
        await tap(tester, 'gear-tab-lenses');
        final text = lookupAppLocalizations(Locale(language));
        final zoom = find.byKey(const Key('lens-zoom'));
        final plain = find.byKey(const Key('lens-plain'));

        expect(
          tester.widget<Text>(find.byKey(const Key('gear-count-lenses'))).data,
          '3',
        );
        for (final value in [
          '35–70 mm',
          'f/3.5–4.5',
          'Leica M',
          text.serialValue('S-9'),
          text.favorite,
          'Zeiss Model',
        ]) {
          expect(shows(zoom, value), findsWidgets, reason: value);
        }
        expect(shows(plain, text.unknownMount), findsOneWidget);
        expect(
          within(find.byKey(const Key('gear-previous')), 'lens-old'),
          findsOneWidget,
        );
        expect(
          tester.getTopLeft(plain).dy,
          lessThan(tester.getTopLeft(zoom).dy),
        );
      });

      testWidgets('tells unread and empty lenses apart, and refreshes', (
        tester,
      ) async {
        server.lensesFail = true;
        await openGear(tester);
        await tap(tester, 'gear-tab-lenses');
        expect(find.byKey(const Key('lenses-failed')), findsOneWidget);
        expect(find.byKey(const Key('lenses-empty')), findsNothing);

        server.lensesFail = false;
        await tap(tester, 'lenses-retry');
        expect(find.byKey(const Key('lenses-empty')), findsOneWidget);

        server.lenses = [lens('new')];
        await pull(tester, 'lenses');
        expect(find.byKey(const Key('lens-new')), findsOneWidget);
      });

      testWidgets('searches both kinds by name and serial', (tester) async {
        server.cameras = [
          camera('pocket', 'Pocket', {
            'brand': 'Canon',
            'builtInLens': {
              'name': 'Pocket Lens',
              'apertures': <num>[],
              'focalMinMm': 40,
              'focalMaxMm': 40,
              'maxApertureWide': 1.7,
              'maxApertureTele': null,
              'serialNumber': 'L-2',
            },
          }),
          camera('other', 'Other'),
        ];
        server.lenses = [
          lens('fifty', {'serialNumber': 'S-9'}),
          lens('wide'),
        ];
        await openGear(tester);
        final field = find.byKey(const Key('gear-search'));
        String? number(String tab) =>
            tester.widget<Text>(find.byKey(Key('gear-count-$tab'))).data;
        Future<void> type(String value) async {
          await tester.enterText(field, value);
          await tester.pumpAndSettle();
        }

        for (final value in ['  canon   MODEL ', 'pock', 'l-2']) {
          await type(value);
          expect(find.byKey(const Key('camera-pocket')), findsOneWidget);
          expect(find.byKey(const Key('camera-other')), findsNothing);
          expect((number('cameras'), number('lenses')), ('1', '0'));
        }

        await type('s-9');
        expect(find.byKey(const Key('cameras-none')), findsOneWidget);
        await tap(tester, 'gear-tab-lenses');
        expect(find.byKey(const Key('lens-fifty')), findsOneWidget);
        expect(find.byKey(const Key('lens-wide')), findsNothing);

        await type('nothing');
        expect(find.byKey(const Key('lenses-none')), findsOneWidget);
        expect(find.byKey(const Key('lenses-empty')), findsNothing);
        await tap(tester, 'lenses-clear');
        expect(find.byKey(const Key('lens-wide')), findsOneWidget);
        expect((number('cameras'), number('lenses')), ('2', '2'));
      });

      testWidgets('shows what a fixed-lens camera records', (tester) async {
        server.cameras = [
          camera('fixed', 'Pocket', {
            'ownership': 'previouslyOwned',
            'serialNumber': 'C-1',
            'builtInLens': {
              'name': 'Canon 40mm',
              'apertures': [1.7, 2.8],
              'focalMinMm': 40,
              'focalMaxMm': 40,
              'maxApertureWide': 1.7,
              'maxApertureTele': null,
              'serialNumber': 'L-2',
            },
            'shutterSpeeds': ['2/1', '7/10', '1/125'],
            'hasBulb': true,
            'hasTime': true,
            'condition': 'good',
            'purchaseDate': '2024-03-12',
            'purchasePrice': {'amount': '120', 'currency': 'USD'},
            'notes': '**Sticky** shutter',
          }),
        ];
        await openGear(tester);
        final sent = server.requests.length;
        await tap(tester, 'camera-fixed');
        final text = lookupAppLocalizations(Locale(language));
        final details = find.byKey(const Key('gear-details'));

        for (final value in [
          text.previouslyOwned,
          'Canon 40mm',
          '40 mm',
          'f/1.7',
          'f/2.8',
          'C-1',
          'L-2',
          '2s',
          '0.7s',
          '1/125',
          'B',
          'T',
          text.conditionName('good'),
          formatDate('2024-03-12', language),
          formatMoney('120', 'USD', language),
          '**Sticky** shutter',
          text.gearOnWeb,
        ]) {
          expect(shows(details, value), findsWidgets, reason: value);
        }
        expect(find.byKey(const Key('field-mount')), findsNothing);
        expect(server.requests, hasLength(sent));
      });

      testWidgets('leaves out what an interchangeable camera has not', (
        tester,
      ) async {
        server.cameras = [
          camera('body', 'Body', {'mountName': 'Leica M'}),
        ];
        await openGear(tester);
        await tap(tester, 'camera-body');

        expect(
          shows(find.byKey(const Key('field-mount')), 'Leica M'),
          findsOneWidget,
        );
        for (final absent in [
          'field-serial',
          'field-lensName',
          'field-condition',
          'field-notes',
          'section-speeds',
          'section-markings',
        ]) {
          expect(find.byKey(Key(absent)), findsNothing, reason: absent);
        }
      });

      testWidgets('shows what a lens records and leaves out the rest', (
        tester,
      ) async {
        server.lenses = [
          lens('zoom', {
            'ownership': 'previouslyOwned',
            'serialNumber': 'S-9',
            'mountName': 'Leica M',
            'focalMinMm': 35,
            'focalMaxMm': 70,
            'maxApertureWide': 3.5,
            'maxApertureTele': 4.5,
            'apertures': [5.6, 8],
            'condition': 'fair',
            'purchaseDate': '2024-03-12',
            'purchasePrice': {'amount': '80', 'currency': 'USD'},
            'notes': 'Haze',
          }),
          lens('plain', {'mountName': null}),
        ];
        await openGear(tester);
        await tap(tester, 'gear-tab-lenses');
        final sent = server.requests.length;
        await tap(tester, 'lens-zoom');
        final text = lookupAppLocalizations(Locale(language));
        final details = find.byKey(const Key('gear-details'));

        for (final value in [
          text.previouslyOwned,
          '35–70 mm',
          'f/3.5–4.5',
          'f/5.6',
          'f/8',
          'Leica M',
          'S-9',
          text.conditionName('fair'),
          formatDate('2024-03-12', language),
          formatMoney('80', 'USD', language),
          'Haze',
          text.gearOnWeb,
        ]) {
          expect(shows(details, value), findsWidgets, reason: value);
        }
        expect(server.requests, hasLength(sent));

        await tester.tap(find.byType(BackButton));
        await tester.pumpAndSettle();
        await tap(tester, 'lens-plain');
        expect(shows(details, text.unknownMount), findsOneWidget);
        for (final absent in [
          'field-serialNumber',
          'field-condition',
          'field-notes',
          'section-markings',
        ]) {
          expect(find.byKey(Key(absent)), findsNothing, reason: absent);
        }
      });
    });
  }
}
