import 'dart:io';

import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:rollbound/data/services/local_store.dart';

void main() {
  late Directory folder;
  late FileStore store;

  setUp(() async {
    folder = await Directory.systemTemp.createTemp('logbook');
    store = FileStore(() async => folder);
  });
  tearDown(() => folder.delete(recursive: true));

  File file(String name) => File('${folder.path}/$name');

  /// As after closing the app.
  Future<Object?> kept() async =>
      (await FileStore(() async => folder).read())?['value'];

  test('keeps what was written, and names its account', () async {
    expect(await kept(), isNull);
    await store.write('user-1', {'value': 'first'});

    expect(await kept(), 'first');
    expect((await store.read())?['accountId'], 'user-1');

    await store.clear();
    expect(await kept(), isNull);
    expect(folder.listSync(), isEmpty);
  });

  test('keeps the previous store when a write is interrupted', () async {
    await store.write('user-1', {'value': 'first'});
    // The app was closed halfway through the next write.
    await file('logbook.json.tmp').writeAsString('{"value":"sec');
    expect(await kept(), 'first');

    await store.write('user-1', {'value': 'second'});
    expect(await kept(), 'second');
  });

  test('keeps the previous store when a write fails', () async {
    await store.write('user-1', {'value': 'first'});
    // The next write cannot be made.
    await Directory('${folder.path}/logbook.json.tmp').create();
    await expectLater(
      store.write('user-1', {'value': 'second'}),
      throwsA(isA<FileSystemException>()),
    );
    expect(await kept(), 'first');

    // A failed write does not stop the later ones.
    await Directory('${folder.path}/logbook.json.tmp').delete();
    await store.write('user-1', {'value': 'third'});
    expect(await kept(), 'third');
  });

  test('writes one at a time, in the order asked', () async {
    await Future.wait([
      for (var count = 0; count < 20; count++)
        store.write('user-1', {'value': count}),
    ]);

    expect(await kept(), 19);
  });

  test('clears when the backup exclusion fails, and writes nothing', () async {
    await store.write('user-1', {'value': 'first'});
    final failing = FileStore(
      () async => folder,
      exclude: (_) async => throw PlatformException(code: 'backup'),
    );

    await expectLater(
      failing.write('user-1', {'value': 'second'}),
      throwsA(isA<PlatformException>()),
    );
    expect(await kept(), 'first');
    await failing.clear();
    expect(folder.listSync(), isEmpty);
  });

  test('reads nothing from an outdated file', () async {
    await file('logbook.json')
        .writeAsString('{"version":0,"accountId":"user-1","value":"old"}');
    expect(await kept(), isNull);
  });

  test('names the account of an outdated file with pending changes, and keeps '
      'it', () async {
    const content = '{"version":0,"accountId":"user-1","pending":[{},{}]}';
    await file('logbook.json').writeAsString(content);

    await expectLater(
      store.read(),
      throwsA(
        isA<OutdatedStore>()
            .having((error) => error.accountId, 'accountId', 'user-1')
            .having((error) => error.unsent, 'unsent', 2),
      ),
    );
    expect(await file('logbook.json').readAsString(), content);
  });

  test('fails on a file that may hold changes it cannot read', () async {
    for (final content in [
      'not json',
      '[]',
      // No account to ask for.
      '{"version":0,"pending":[{}]}',
    ]) {
      await file('logbook.json').writeAsString(content);
      await expectLater(kept(), throwsA(anything), reason: content);
    }
  });
}
