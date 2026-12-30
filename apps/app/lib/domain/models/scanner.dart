/// A model of scanning equipment that a scan can name. The app only chooses one.
class Scanner {
  Scanner({required this.id, required this.name, required this.archived});

  final String id, name;
  final bool archived;
}
