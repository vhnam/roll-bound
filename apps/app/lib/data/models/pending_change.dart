import 'package:rollbound/data/models/new_rolls_json.dart';
import 'package:rollbound/data/models/roll_action_json.dart';
import 'package:rollbound/domain/models/new_rolls.dart';
import 'package:rollbound/domain/models/roll_action.dart';
import 'package:rollbound/domain/models/roll_projection.dart';

sealed class ChangeEntries {
  const ChangeEntries();
  List<String> get rollIds;
  Map<String, Object?> get body;
}

class ActionEntries extends ChangeEntries {
  const ActionEntries(this.rollId, this.expectedVersion, this.input);
  final String rollId;
  final int expectedVersion;
  final ActionInput input;

  @override
  List<String> get rollIds => [rollId];
  @override
  Map<String, Object?> get body => actionToJson(input, expectedVersion);
}

class AddEntries extends ChangeEntries {
  const AddEntries(this.input, this.stock, this.createdAt);
  final NewRolls input;
  final RollStock stock;
  final String createdAt;

  @override
  List<String> get rollIds => input.ids;
  @override
  Map<String, Object?> get body => newRollsToJson(input);
}

/// One durable queue entry. Only this codec knows the file's JSON shape.
class Change {
  const Change({
    required this.id,
    required this.entries,
    this.titles = const {},
    this.attempted = false,
    this.problem,
    this.fields = const {},
    this.badAnswer = false,
    this.neverAdded = false,
  });

  final String id;
  final ChangeEntries entries;
  final Map<String, String> titles;
  final bool attempted, badAnswer, neverAdded;
  final ActionProblem? problem;
  final Set<String> fields;

  List<String> get rollIds => entries.rollIds;
  Map<String, Object?> get body => entries.body;
  ActionEntries? get action => switch (entries) {
    final ActionEntries action => action,
    AddEntries() => null,
  };
  AddEntries? get add => switch (entries) {
    final AddEntries add => add,
    ActionEntries() => null,
  };

  Change withState({
    bool? attempted,
    ActionProblem? problem,
    Set<String>? fields,
    bool? badAnswer,
    bool? neverAdded,
  }) => Change(
    id: id,
    entries: entries,
    titles: titles,
    attempted: attempted ?? this.attempted,
    problem: problem ?? this.problem,
    fields: fields ?? this.fields,
    badAnswer: badAnswer ?? this.badAnswer,
    neverAdded: neverAdded ?? this.neverAdded,
  );

  factory Change.fromJson(Map<String, dynamic> json) {
    final body = json['body'] as Map<String, dynamic>;
    final ChangeEntries entries;
    if (body.containsKey('ids')) {
      final stock = json['stock'] as Map<String, dynamic>;
      final input = newRollsFromJson(body);
      final ids = List<String>.of(input.ids);
      if (ids.isEmpty || ids.toSet().length != ids.length) {
        throw const FormatException('add IDs');
      }
      final createdAt = json['createdAt'] as String;
      DateTime.parse(createdAt);
      entries = AddEntries(input, (
        brand: stock['brand'] as String,
        name: stock['name'] as String,
        manufacturer: stock['manufacturer'] as String?,
        archived: stock['status'] == 'archived',
      ), createdAt);
    } else {
      final input = actionInputFromJson(body);
      if (input == null) throw const FormatException('unknown action');
      final version = body['expectedVersion'] as int;
      if (version < 1) throw const FormatException('roll version');
      entries = ActionEntries(json['rollId'] as String, version, input);
    }
    final problem = json['problem'] as String?;
    return Change(
      id: json['id'] as String,
      entries: entries,
      attempted: json['attempted'] as bool,
      titles: Map<String, String>.from(json['titles'] as Map? ?? {}),
      problem: problem == null ? null : ActionProblem.values.byName(problem),
      fields: Set<String>.from(json['fields'] as List? ?? []),
      badAnswer: json['badAnswer'] as bool? ?? false,
      neverAdded: json['neverAdded'] as bool? ?? false,
    );
  }

  Map<String, Object?> toJson() => {
    'id': id,
    'body': body,
    'attempted': attempted,
    'titles': titles,
    if (problem != null) 'problem': problem!.name,
    if (fields.isNotEmpty) 'fields': fields.toList(),
    if (badAnswer) 'badAnswer': true,
    if (neverAdded) 'neverAdded': true,
    if (action case final entry?) 'rollId': entry.rollId,
    if (add case final entry?) ...{
      'createdAt': entry.createdAt,
      'stock': {
        'brand': entry.stock.brand,
        'name': entry.stock.name,
        'manufacturer': entry.stock.manufacturer,
        'status': entry.stock.archived ? 'archived' : 'active',
      },
    },
  };
}
