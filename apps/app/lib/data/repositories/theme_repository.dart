import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:material_ui/material_ui.dart';

/// The theme chosen on this phone, which signing out keeps. It follows the
/// phone until one is chosen.
class ThemeRepository extends ValueNotifier<ThemeMode> {
  ThemeRepository() : super(ThemeMode.system);

  final _storage = const FlutterSecureStorage();

  Future<void> load() async {
    try {
      final name = await _storage.read(key: 'theme');
      value = ThemeMode.values.asNameMap()[name] ?? value;
    } catch (_) {
      // Unreadable storage: the phone's theme.
    }
  }

  Future<void> choose(ThemeMode mode) async {
    value = mode;
    try {
      await _storage.write(key: 'theme', value: mode.name);
    } catch (_) {
      // It holds until the app closes.
    }
  }
}
