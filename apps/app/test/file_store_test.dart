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
  Future<Object?> kept([String account = 'user-1']) async =>
      (await FileStore(() async => folder).read(account))?['value'];

  test('keeps what was written, for its account alone', () async {
    expect(await kept(), isNull);
    await store.write('user-1', {'value': 'first'});

    expect(await kept(), 'first');
    expect(await kept('user-2'), isNull);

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

  test('fails on a file that may hold changes it cannot read', () async {
    for (final content in [
      'not json',
      '[]',
      '{"version":0,"accountId":"user-1","pending":[{}]}',
    ]) {
      await file('logbook.json').writeAsString(content);
      await expectLater(kept(), throwsA(anything), reason: content);
    }
  });
}
