import 'package:material_ui/material_ui.dart';

import 'package:rollbound/domain/models/camera.dart';
import 'package:rollbound/domain/models/gear.dart';
import 'package:rollbound/ui/core/design/app_badge.dart';
import 'package:rollbound/ui/core/design/empty_state.dart';
import 'package:rollbound/ui/core/design/section.dart';
import 'package:rollbound/ui/core/design/shell.dart';
import 'package:rollbound/ui/core/design/tokens.dart';
import 'package:rollbound/ui/core/format.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';
import 'package:rollbound/ui/features/gear/view_models/gear_view_model.dart';

/// The account's cameras: the owned ones, then those previously owned.
class GearScreen extends StatelessWidget {
  const GearScreen({
    super.key,
    required this.gear,
    required this.accountButton,
  });

  final GearViewModel gear;
  final Widget accountButton;

  @override
  Widget build(BuildContext context) {
    final text = AppLocalizations.of(context);
    return DefaultTabController(
      length: 1,
      child: ListenableBuilder(
        listenable: gear,
        builder: (context, _) => Scaffold(
          appBar: BrandAppBar(actions: [accountButton]),
          body: SafeArea(
            child: Column(
              children: [
                PageTitle(text.gear),
                if (!gear.read)
                  Expanded(child: _unread(text))
                else ...[
                  TabBar(
                    isScrollable: true,
                    tabAlignment: TabAlignment.start,
                    tabs: [
                      Tab(
                        key: const Key('gear-tab-cameras'),
                        child: Row(
                          children: [
                            Text(text.cameras),
                            const SizedBox(width: Space.sm),
                            Text(
                              '${gear.cameras.length}',
                              key: const Key('gear-count-cameras'),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  Expanded(
                    child: TabBarView(children: [_cameras(context, text)]),
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _unread(AppLocalizations text) => Center(
    child: gear.fetching
        ? const CircularProgressIndicator(key: Key('gear-loading'))
        : EmptyState(
            key: const Key('gear-failed'),
            icon: Icons.cloud_off_outlined,
            title: text.camerasFailed,
            action: FilledButton(
              key: const Key('gear-retry'),
              onPressed: gear.load,
              child: Text(text.retry),
            ),
          ),
  );

  Widget _cameras(BuildContext context, AppLocalizations text) {
    final ids = shortIds(gear.cameras);
    return RefreshIndicator(
      onRefresh: () async {
        final messenger = ScaffoldMessenger.of(context);
        if (await gear.load()) return;
        messenger.showSnackBar(
          SnackBar(
            key: const Key('refresh-failed'),
            content: Text(text.camerasFailed),
          ),
        );
      },
      child: ListView(
        key: const Key('cameras'),
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(Space.lg),
        children: [
          if (gear.cameras.isEmpty)
            EmptyState(
              key: const Key('cameras-empty'),
              icon: Icons.photo_camera_outlined,
              title: text.noCameras,
              description: text.addCamerasOnWeb,
            ),
          for (final owned in [true, false])
            if (gear.cameras.any((camera) => camera.owned == owned))
              Section(
                key: Key(owned ? 'gear-owned' : 'gear-previous'),
                title: owned ? text.owned : text.previouslyOwned,
                divided: true,
                children: [
                  for (final camera in gear.cameras)
                    if (camera.owned == owned)
                      _row(text, camera, ids[camera.id]),
                ],
              ),
        ],
      ),
    );
  }

  Widget _row(AppLocalizations text, Camera camera, String? shortId) {
    final lens = camera.builtInLens;
    final serials = [
      if (camera.serialNumber case final serial?)
        lens == null ? text.serialValue(serial) : text.cameraSerial(serial),
      if (lens?.serialNumber case final serial?) text.lensSerial(serial),
    ];
    return ListTile(
      key: Key('camera-${camera.id}'),
      title: Text(camera.title),
      subtitle: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (camera.nickname != null) Text('${camera.brand} ${camera.model}'),
          Text(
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
          ),
          ...serials.map(Text.new),
          if (shortId != null) Text(text.shortIdValue(shortId)),
          if (camera.favorite || camera.loaded) ...[
            const SizedBox(height: Space.xs),
            Wrap(
              spacing: Space.sm,
              runSpacing: Space.xs,
              children: [
                if (camera.favorite) AppBadge(text.favorite),
                if (camera.loaded)
                  AppBadge(text.loadedBadge, tone: BadgeTone.info),
              ],
            ),
          ],
        ],
      ),
    );
  }
}
