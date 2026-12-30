import 'package:google_sign_in/google_sign_in.dart';

/// The phone's Google account picker.
class GoogleAuth {
  GoogleAuth({required this.clientId});

  /// The web's OAuth client, so that the server accepts the token.
  final String clientId;
  Future<void>? _ready;

  Future<void> _initialize() =>
      _ready ??= GoogleSignIn.instance.initialize(serverClientId: clientId);

  /// Null when the person cancels.
  Future<String?> idToken() async {
    await _initialize();
    try {
      final account = await GoogleSignIn.instance.authenticate();
      return account.authentication.idToken ??
          (throw StateError('Google returned no ID token.'));
    } on GoogleSignInException catch (error) {
      if (error.code == GoogleSignInExceptionCode.canceled) return null;
      rethrow;
    }
  }

  Future<void> signOut() async {
    await _initialize();
    await GoogleSignIn.instance.signOut();
  }
}
