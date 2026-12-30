/// An address from `--dart-define=[name]=…`: the API's, or the website's.
Uri parseServerUrl(
  String value, {
  required bool release,
  String name = 'SERVER_URL',
}) {
  final url = Uri.tryParse(value);
  if (url == null ||
      !url.hasAuthority ||
      !url.isScheme('https') && (release || !url.isScheme('http'))) {
    throw StateError(
      '$name must be ${release ? 'an https' : 'an http or https'} URL, got "$value".',
    );
  }
  return url;
}
