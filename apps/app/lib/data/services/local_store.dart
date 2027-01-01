import 'dart:convert';
import 'dart:io';

import 'package:flutter/services.dart';
import 'package:path_provider/path_provider.dart';

/// Unsent changes kept in a shape that this version cannot read.
class OutdatedStore implements Exception {
  const OutdatedStore(this.accountId, this.unsent);

  final String accountId;
  final int unsent;
}

/// What the phone keeps of one account's logbook.
abstract interface class LocalStore {
  /// What is kept, of the account that its `accountId` names; null when nothing
  /// is. Throws when what is kept cannot be read and may hold pending changes:
  /// it must not be written over. [OutdatedStore] when it still names whose they
  /// are.
  Future<Map<String, dynamic>?> read();

  /// Replaces everything kept, another account's too.
  Future<void> write(String accountId, Map<String, Object?> content);

  Future<void> clear();
}

/// Raise when what is kept changes its shape: an older file is not read.
const _version = 1;

/// One JSON file, replaced whole by renaming a new one over it.
class FileStore implements LocalStore {
  FileStore(this._folder, {this._exclude = excludeFromBackup});

  final Future<Directory> Function() _folder;

  /// Called before a write, so that its failure never stops a [clear].
  final Future<void> Function(Directory folder) _exclude;
  Future<void> _last = Future.value();

  /// One task at a time, in the order asked.
  Future<T> _inTurn<T>(Future<T> Function(File file) task) {
    final result = _last.then(
      (_) async => task(File('${(await _folder()).path}/logbook.json')),
    );
    _last = result.then((_) {}, onError: (_) {});
    return result;
  }

  File _temporaryFile(File file) => File('${file.path}.tmp');

  @override
  Future<Map<String, dynamic>?> read() => _inTurn((file) async {
    if (!await file.exists()) return null;
    final kept = jsonDecode(await file.readAsString()) as Map<String, dynamic>;
    if (kept['version'] != _version) {
      final unsent = (kept['pending'] as List?)?.length ?? 0;
      if (unsent == 0) return null;
      if (kept['accountId'] case final String accountId) {
        throw OutdatedStore(accountId, unsent);
      }
      throw const FormatException('pending changes of another version');
    }
    return kept;
  });

  @override
  Future<void> write(String accountId, Map<String, Object?> content) =>
      _inTurn((file) async {
        await _exclude(file.parent);
        final temporary = _temporaryFile(file);
        await temporary.writeAsString(
          jsonEncode({...content, 'version': _version, 'accountId': accountId}),
          flush: true,
        );
        await temporary.rename(file.path);
      });

  @override
  Future<void> clear() => _inTurn((file) async {
    for (final kept in [file, _temporaryFile(file)]) {
      if (await kept.exists()) await kept.delete();
    }
  });
}

/// The app's private folder for the store, left out of the phone's backups:
/// Android by `res/xml/data_extraction_rules.xml`, iOS by [excludeFromBackup].
Future<Directory> logbookFolder() async {
  final support = await getApplicationSupportDirectory();
  return Directory('${support.path}/logbook').create(recursive: true);
}

/// Asks the iOS runner to leave [folder] out of backups.
Future<void> excludeFromBackup(Directory folder) async {
  if (Platform.isIOS) {
    await const MethodChannel('rollbound/backup')
        .invokeMethod<void>('exclude', folder.path);
  }
}
