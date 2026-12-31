/// The website's pages that the app links to, under `LANDING_URL`.
enum WebsitePage {
  help('/support'),
  terms('/terms'),
  privacy('/privacy');

  const WebsitePage(this.path);

  final String path;
}
