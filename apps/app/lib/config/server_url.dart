/// The API's address, from `--dart-define=SERVER_URL=…`.
Uri parseServerUrl(String value, {required bool release}) {
  final url = Uri.tryParse(value);
  if (url == null ||
      !url.hasAuthority ||
      !url.isScheme('https') && (release || !url.isScheme('http'))) {
    throw StateError(
      'SERVER_URL must be ${release ? 'an https' : 'an http or https'} URL, got "$value".',
    );
  }
  return url;
}
