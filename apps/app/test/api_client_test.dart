import 'dart:async';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:rollbound/data/services/api_client.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test('a late 401 of a cleared session ends nothing', () async {
    FlutterSecureStorage.setMockInitialValues({});
    final answer = Completer<http.Response>();
    final api = ApiClient(
      serverUrl: Uri.parse('https://roll.example'),
      client: MockClient((_) => answer.future),
    );
    var ended = 0;
    api.onUnauthorized = () async => ended++;

    final asked = api.get('/api/film-rolls');
    await api.clearCookies();
    answer.complete(http.Response('{}', 401));
    await asked;

    expect(ended, 0);
  });
}
