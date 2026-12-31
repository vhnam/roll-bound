import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:integration_test/integration_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:rollbound/data/services/google_auth.dart';
import 'package:rollbound/domain/models/new_id.dart';
import 'package:rollbound/ui/app/app.dart';
import 'package:rollbound/data/services/local_store.dart';

const _server = String.fromEnvironment('SERVER_URL');

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets(
    'signs in, discards a roll, returns it and signs out on a real API',
    (tester) async {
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
      final password = newId();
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

      final stockId = newId(), rollId = newId();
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
          store: FileStore(logbookFolder),
          landingUrl: Uri.parse('https://site.example'),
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

      // Discard, then back to stock: each action only appears once the server
      // has recorded the one before it.
      await tap('action-discard');
      await tester.enterText(find.byKey(const Key('reason')), 'Light leak');
      await tap('save');
      await waitFor('action-returnToStock');
      await tap('action-returnToStock');
      await tap('save');
      await waitFor('action-discard');

      await tester.pageBack();
      await tester.pumpAndSettle();

      await tap('menu');
      expect(find.text(email), findsOneWidget);
      await tap('settings');
      await tester.scrollUntilVisible(
        find.byKey(const Key('sign-out')),
        200,
        scrollable: find.byType(Scrollable).last,
      );
      await tester.pumpAndSettle();
      await tap('sign-out');
      await waitFor('sign-in');
    },
  );
}
