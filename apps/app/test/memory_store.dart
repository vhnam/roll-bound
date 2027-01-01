import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:rollbound/data/services/local_store.dart';

/// The local store, without a file. Encoded, as the file would hold it.
class MemoryStore implements LocalStore {
  String? content;
  bool clearFails = false;
  bool writeFails = false;
  bool failNextWrite = false;

  /// Holds the next write back.
  Completer<void>? heldWrite;

  @override
  Future<Map<String, dynamic>?> read() async {
    if (content == null) return null;
    final kept = jsonDecode(content!) as Map<String, dynamic>;
    // As [FileStore] reads a file of version 0 with pending changes.
    if (kept['version'] == 0) {
      throw OutdatedStore(
        kept['accountId'] as String,
        (kept['pending'] as List).length,
      );
    }
    return kept;
  }

  @override
  Future<void> write(String accountId, Map<String, Object?> data) async {
    final fails = failNextWrite;
    failNextWrite = false;
    if (heldWrite case final held?) {
      heldWrite = null;
      await held.future;
    }
    if (writeFails || fails) throw const FileSystemException('write');
    content = jsonEncode({...data, 'accountId': accountId});
  }

  @override
  Future<void> clear() async {
    if (clearFails) throw const FileSystemException('clear');
    content = null;
  }
}
