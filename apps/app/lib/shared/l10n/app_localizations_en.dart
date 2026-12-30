// ignore: unused_import
import 'package:intl/intl.dart' as intl;

import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for English (`en`).
class AppLocalizationsEn extends AppLocalizations {
  AppLocalizationsEn([String locale = 'en']) : super(locale);

  @override
  String get email => 'Email';

  @override
  String get password => 'Password';

  @override
  String get signIn => 'Sign in';

  @override
  String get signOut => 'Sign out';

  @override
  String get account => 'Account';

  @override
  String get webAccountHint =>
      'Create your account and reset your password on the web.';

  @override
  String get emailRequired => 'Enter your email.';

  @override
  String get passwordRequired => 'Enter your password.';

  @override
  String get wrongCredentials => 'The email or password is incorrect.';

  @override
  String get noConnection => 'Cannot reach Rollbound. Check your connection.';

  @override
  String get somethingWrong => 'Something went wrong. Try again.';

  @override
  String get retry => 'Retry';

  @override
  String get restored => 'Your archived account was restored.';

  @override
  String get continueWithGoogle => 'Continue with Google';

  @override
  String get googleFailed => 'Google sign-in failed. Try again.';

  @override
  String get usePassword =>
      'This email already has a password account. Sign in with your password.';
}
