enum SessionStatus {
  starting,
  unreachable,
  signedOut,
  signedIn,

  /// Signed in, but the phone keeps another account's unsent changes: nothing
  /// is opened until their removal is agreed.
  otherAccount,
}

enum SignInFailure {
  wrongCredentials,
  noConnection,
  unknown,
  googleFailed,
  usePassword,
}

/// Who is signed in, as the account or Google names them.
class SessionUser {
  const SessionUser({
    required this.id,
    required this.name,
    required this.email,
    this.image,
    this.admin = false,
  });

  /// The account's ID on the server.
  final String id;

  final String name, email;

  /// The address of their picture.
  final String? image;

  /// An administrator's account can't be deleted.
  final bool admin;
}

/// Why a change of the account did not happen.
enum AccountFailure {
  wrongPassword,
  passwordAlreadySet,

  /// The sign-in is too old to delete without a password.
  signInAgain,

  /// No answer: it needs a connection.
  noConnection,
  failed,
}

/// What became of the account that was just signed out.
enum AccountClosed { archived, deleted }
