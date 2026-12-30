enum SessionStatus { starting, unreachable, signedOut, signedIn }

enum SignInFailure {
  wrongCredentials,
  noConnection,
  unknown,
  googleFailed,
  usePassword,
}

/// Who is signed in, as the account or Google names them.
class SessionUser {
  const SessionUser({required this.name, required this.email, this.image});

  final String name, email;

  /// The address of their picture.
  final String? image;
}
