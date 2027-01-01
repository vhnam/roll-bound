import 'package:material_ui/material_ui.dart';

import 'package:rollbound/domain/models/camera.dart';
import 'package:rollbound/domain/models/gear.dart';
import 'package:rollbound/domain/models/lens.dart';
import 'package:rollbound/ui/core/design/app_badge.dart';
import 'package:rollbound/ui/core/design/empty_state.dart';
import 'package:rollbound/ui/core/design/search_field.dart';
import 'package:rollbound/ui/core/design/section.dart';
import 'package:rollbound/ui/core/design/shell.dart';
import 'package:rollbound/ui/core/design/tokens.dart';
import 'package:rollbound/ui/core/format.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';
import 'package:rollbound/ui/core/saved_copy_time.dart';
import 'package:rollbound/ui/features/gear/view_models/gear_view_model.dart';
import 'package:rollbound/ui/features/gear/views/camera_screen.dart';
import 'package:rollbound/ui/features/gear/views/lens_screen.dart';

/// The account's cameras and lenses: the owned ones, then those previously owned.
class GearScreen extends StatefulWidget {
  const GearScreen({super.key, required this.gear});

  final GearViewModel gear;

  @override
  State<GearScreen> createState() => _GearScreenState();
}

class _GearScreenState extends State<GearScreen> {
  // The view model keeps the search while the screen is closed.
  late final _search = TextEditingController(text: gear.search);
  GearViewModel get gear => widget.gear;

  @override
  void initState() {
    super.initState();
    _search.addListener(() => gear.search = _search.text);
  }

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    return DefaultTabController(
      length: 2,
      child: ListenableBuilder(
        listenable: gear,
        builder: (context, _) => Scaffold(
          appBar: AppBar(),
          body: PageBody(
            child: Column(
              children: [
                PageTitle(text.gear),
                TabBar(
                  isScrollable: true,
                  tabAlignment: TabAlignment.start,
                  tabs: [
                    _tab('cameras', text.cameras, gear.cameras),
                    _tab('lenses', text.lenses, gear.lenses),
                  ],
                ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(
                    Space.lg,
                    Space.md,
                    Space.lg,
                    0,
                  ),
                  child: SearchField(
                    key: const Key('gear-search'),
                    controller: _search,
                    hint: text.searchGear,
                  ),
                ),
                Expanded(
                  child: TabBarView(
                    children: [
                      _list(
                        context,
                        text,
                        gear.cameras,
                        name: 'cameras',
                        failed: text.camerasFailed,
                        none: text.noCamerasFound,
                        empty: EmptyState(
                          key: const Key('cameras-empty'),
                          icon: Icons.photo_camera_outlined,
                          title: text.noCameras,
                          description: text.addCamerasOnWeb,
                        ),
                        row: (camera, shortId) => _cameraRow(
                          context,
                          text,
                          camera,
                          shortId,
                          gear.cameras.savedAt,
                        ),
                      ),
                      _list(
                        context,
                        text,
                        gear.lenses,
                        name: 'lenses',
                        failed: text.lensesFailed,
                        none: text.noLensesFound,
                        empty: EmptyState(
                          key: const Key('lenses-empty'),
                          icon: Icons.camera_outlined,
                          title: text.noLenses,
                          description: text.addLensesOnWeb,
                        ),
                        row: (lens, shortId) => _lensRow(
                          context,
                          text,
                          lens,
                          shortId,
                          gear.lenses.savedAt,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  /// The count waits for a read: not knowing is not having none.
  Widget _tab(String name, String label, GearList list) => Tab(
    key: Key('gear-tab-$name'),
    child: Row(
      spacing: Space.sm,
      children: [
        Text(label),
        if (list.read)
          Text('${list.matches.length}', key: Key('gear-count-$name')),
      ],
    ),
  );

  Widget _list<T extends OwnedGear>(
    BuildContext context,
    AppLocalizations text,
    GearList<T> list, {
    required String name,
    required String failed,
    required String none,
    required Widget empty,
    required Widget Function(T item, String? shortId) row,
  }) {
    if (!list.read) {
      return Center(
        child: list.fetching
            ? CircularProgressIndicator(key: Key('$name-loading'))
            : EmptyState(
                key: Key('$name-failed'),
                icon: Icons.cloud_off_outlined,
                title: failed,
                description: text.connectionNeeded,
                action: FilledButton(
                  key: Key('$name-retry'),
                  onPressed: list.load,
                  child: Text(text.retry),
                ),
              ),
      );
    }
    // Over the whole list, so that a search never shows or hides an ID.
    final ids = shortIds(list.items);
    final matches = list.matches;
    final notice = SavedCopyTime(list.savedAt);
    final refresh = RefreshIndicator(
      onRefresh: () async {
        final messenger = ScaffoldMessenger.of(context);
        if (await list.load()) return;
        messenger.showSnackBar(
          SnackBar(key: const Key('refresh-failed'), content: Text(failed)),
        );
      },
      child: ListView(
        key: Key(name),
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(Space.lg),
        children: [
          if (matches.isEmpty)
            gear.search.trim().isEmpty
                ? empty
                : EmptyState(
                    key: Key('$name-none'),
                    icon: Icons.search_off,
                    title: none,
                    action: OutlinedButton(
                      key: Key('$name-clear'),
                      onPressed: _search.clear,
                      child: Text(text.clearSearch),
                    ),
                  ),
          for (final owned in [true, false])
            if (matches.any((item) => item.owned == owned))
              Section(
                key: Key(owned ? 'gear-owned' : 'gear-previous'),
                title: owned ? text.owned : text.previouslyOwned,
                divided: true,
                children: [
                  for (final item in matches)
                    if (item.owned == owned) row(item, ids[item.id]),
                ],
              ),
        ],
      ),
    );
    return Column(
      children: [
        notice,
        Expanded(child: refresh),
      ],
    );
  }

  Widget _cameraRow(
    BuildContext context,
    AppLocalizations text,
    Camera camera,
    String? shortId,
    DateTime? savedAt,
  ) {
    final lens = camera.builtInLens;
    final serials = [
      if (camera.serialNumber case final serial?)
        lens == null ? text.serialValue(serial) : text.cameraSerial(serial),
      if (lens?.serialNumber case final serial?) text.lensSerial(serial),
    ];
    return _row(
      text,
      camera,
      key: 'camera-${camera.id}',
      onTap: () => openCamera(context, camera, savedAt),
      details: [
        [
          text.formatName(selectKey(camera.format)),
          if (lens != null)
            text.builtInLens(
              formatFocalLength(lens.focalMinMm, lens.focalMaxMm),
              formatMaxAperture(lens.maxApertureWide, lens.maxApertureTele),
            )
          else if (camera.mountName case final mount?)
            text.mountNamed(mount)
          else
            text.unknownMount,
        ].join(' · '),
        ...serials,
      ],
      shortId: shortId,
      loaded: gear.isLoaded(camera),
    );
  }

  Widget _lensRow(
    BuildContext context,
    AppLocalizations text,
    Lens lens,
    String? shortId,
    DateTime? savedAt,
  ) => _row(
    text,
    lens,
    key: 'lens-${lens.id}',
    onTap: () => openLens(context, lens, savedAt),
    details: [
      [
        formatFocalLength(lens.focalMinMm, lens.focalMaxMm),
        formatMaxAperture(lens.maxApertureWide, lens.maxApertureTele),
        lens.mountName ?? text.unknownMount,
      ].join(' · '),
      if (lens.serialNumber case final serial?) text.serialValue(serial),
    ],
    shortId: shortId,
  );

  Widget _row(
    AppLocalizations text,
    OwnedGear item, {
    required String key,
    required List<String> details,
    required String? shortId,
    bool loaded = false,
    VoidCallback? onTap,
  }) => ListTile(
    key: Key(key),
    onTap: onTap,
    title: Text(item.title),
    subtitle: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (item.nickname != null) Text('${item.brand} ${item.model}'),
        ...details.map(Text.new),
        if (shortId != null) Text(text.shortIdValue(shortId)),
        if (item.favorite || loaded) ...[
          const SizedBox(height: Space.xs),
          Wrap(
            spacing: Space.sm,
            runSpacing: Space.xs,
            children: [
              if (item.favorite) AppBadge(text.favorite),
              if (loaded) AppBadge(text.loadedBadge, tone: BadgeTone.info),
            ],
          ),
        ],
      ],
    ),
  );
}
