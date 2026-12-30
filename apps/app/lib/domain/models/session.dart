enum SessionStatus { starting, unreachable, signedOut, signedIn }

enum SignInFailure {
  wrongCredentials,
  noConnection,
  unknown,
  googleFailed,
  usePassword,
}
