import 'dart:convert';
import 'dart:math';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:integration_test/integration_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:rollbound/data/services/google_auth.dart';
import 'package:rollbound/ui/app/app.dart';

const _server = String.fromEnvironment('SERVER_URL');

/// A version 4 UUID: the API takes the client's IDs.
String _uuid() {
  final random = Random.secure();
  final hex = [
    for (var index = 0; index < 32; index++)
      switch (index) {
        12 => '4',
        16 => (8 + random.nextInt(4)).toRadixString(16),
        _ => random.nextInt(16).toRadixString(16),
      },
  ].join();
  return '${hex.substring(0, 8)}-${hex.substring(8, 12)}-'
      '${hex.substring(12, 16)}-${hex.substring(16, 20)}-${hex.substring(20)}';
}

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets('signs in, reads a roll and signs out on a real API', (
    tester,
  ) async {
    final server = Uri.parse(_server);
    // It creates an account, so it never runs against a deployed server.
    expect(
      ['localhost', '127.0.0.1', '10.0.2.2'],
      contains(server.host),
      reason: 'SERVER_URL must be a local API',
    );
    final client = http.Client();
    addTearDown(client.close);
    var cookie = '';
    Future<http.Response> post(String path, Object body) => client.post(
      server.resolve(path),
      headers: {
        'origin': server.origin,
        'content-type': 'application/json',
        'cookie': cookie,
      },
      body: jsonEncode(body),
    );

    // Made up for this run, for an account that is deleted at its end.
    final password = _uuid();
    final email =
        'app-test-${DateTime.now().millisecondsSinceEpoch}@example.com';
    final signUp = await post('/api/auth/sign-up/email', {
      'name': 'App test',
      'email': email,
      'password': password,
    });
    expect(signUp.statusCode, 200, reason: signUp.body);
    cookie = signUp.headers['set-cookie']!.split(';').first;
    addTearDown(() async {
      final deleted = await http.post(
        server.resolve('/api/auth/delete-user'),
        headers: {
          'origin': server.origin,
          'content-type': 'application/json',
          'cookie': cookie,
        },
        body: jsonEncode({'password': password}),
      );
      expect(deleted.statusCode, 200, reason: 'left behind: $email');
    });

    final stockId = _uuid(), rollId = _uuid();
    final stock = await post('/api/film-stocks', {
      'id': stockId,
      'brand': 'Test',
      'name': 'Stock',
      'formats': ['135'],
    });
    expect(stock.statusCode, lessThan(300), reason: stock.body);
    final roll = await post('/api/film-rolls', {
      'ids': [rollId],
      'filmStockId': stockId,
      'format': '135',
    });
    expect(roll.statusCode, lessThan(300), reason: roll.body);

    // The real secure storage, HTTP client and origin check from here on.
    await const FlutterSecureStorage().deleteAll();
    await tester.pumpWidget(
      MainApp(
        serverUrl: server,
        client: client,
        google: GoogleAuth(
          clientId: const String.fromEnvironment('GOOGLE_ANDROID_CLIENT_ID'),
        ),
      ),
    );

    // A network answer schedules no frame, so pumpAndSettle would not wait.
    Future<void> waitFor(String key) async {
      final end = DateTime.now().add(const Duration(seconds: 20));
      while (find.byKey(Key(key)).evaluate().isEmpty) {
        if (DateTime.now().isAfter(end)) fail('"$key" never appeared');
        await tester.pump(const Duration(milliseconds: 100));
      }
      await tester.pumpAndSettle();
    }

    Future<void> tap(String key) async {
      await tester.ensureVisible(find.byKey(Key(key)));
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(Key(key)));
      await tester.pumpAndSettle();
    }

    await waitFor('sign-in');
    await tester.enterText(find.byKey(const Key('email')), email);
    await tester.enterText(find.byKey(const Key('password')), password);
    await tap('sign-in');

    await waitFor('nav-rolls');
    await tap('nav-rolls');
    await waitFor('roll-$rollId');
    await tap('roll-$rollId');
    await waitFor('field-filmStock');
    await tester.pageBack();
    await tester.pumpAndSettle();

    await tap('account');
    expect(find.text(email), findsOneWidget);
    await tap('sign-out');
    await waitFor('sign-in');
  });
}
