/// Every component of the design system, to look at and approve:
/// `flutter run -t lib/gallery.dart`. The app itself does not include it.
library;

import 'package:material_ui/material_ui.dart';

import 'package:rollbound/domain/models/session.dart';
import 'package:rollbound/ui/core/design/user_avatar.dart';
import 'package:rollbound/ui/core/design/icon_tile.dart';
import 'package:rollbound/ui/core/design/profile_card.dart';
import 'package:rollbound/ui/core/design/shell.dart';
import 'package:rollbound/ui/core/design/field_row.dart';
import 'package:rollbound/ui/core/design/app_select.dart';
import 'package:rollbound/ui/core/design/app_badge.dart';
import 'package:rollbound/ui/core/design/buttons.dart';
import 'package:rollbound/ui/core/design/date_field.dart';
import 'package:rollbound/ui/core/design/empty_state.dart';
import 'package:rollbound/ui/core/design/labeled.dart';
import 'package:rollbound/ui/core/design/notice.dart';
import 'package:rollbound/ui/core/design/search_field.dart';
import 'package:rollbound/ui/core/design/section.dart';
import 'package:rollbound/ui/core/design/theme.dart';
import 'package:rollbound/ui/core/design/tokens.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';

void main() => runApp(const Gallery());

class Gallery extends StatefulWidget {
  const Gallery({super.key, this.dark = false});

  final bool dark;

  @override
  State<Gallery> createState() => _GalleryState();
}

class _GalleryState extends State<Gallery> {
  late bool _dark = widget.dark;

  @override
  Widget build(BuildContext context) => MaterialApp(
    debugShowCheckedModeBanner: false,
    theme: _dark ? darkTheme : lightTheme,
    localizationsDelegates: AppLocalizations.localizationsDelegates,
    supportedLocales: AppLocalizations.supportedLocales,
    home: DefaultTabController(
      length: 3,
      child: Scaffold(
        appBar: AppBar(
          title: const Text('Design system'),
          actions: [
            IconButton(
              tooltip: 'Light or dark',
              icon: const Icon(Icons.brightness_6_outlined),
              onPressed: () => setState(() => _dark = !_dark),
            ),
          ],
        ),
        body: const SingleChildScrollView(child: _Components()),
      ),
    ),
  );
}

class _Components extends StatelessWidget {
  const _Components();

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    Widget section(String title, List<Widget> children) => Padding(
      padding: const EdgeInsets.fromLTRB(Space.lg, Space.xl, Space.lg, 0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: Space.md,
        children: [
          Text(title, style: text.titleMedium),
          ...children,
        ],
      ),
    );
    return Padding(
      padding: const EdgeInsets.only(bottom: Space.xl),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          section('Type', [
            Text('Title 20', style: text.titleLarge),
            Text('Heading 16', style: text.titleMedium),
            Text('Body and fields 14', style: text.bodyMedium),
            Text('Caption 12', style: text.bodySmall),
          ]),
          section('Buttons', [
            FilledButton(onPressed: () {}, child: const Text('Default')),
            FilledButton(
              style: secondaryButtonStyle(context),
              onPressed: () {},
              child: const Text('Secondary'),
            ),
            OutlinedButton(onPressed: () {}, child: const Text('Outline')),
            TextButton(onPressed: () {}, child: const Text('Ghost')),
            FilledButton(
              style: destructiveButtonStyle(context),
              onPressed: () {},
              child: const Text('Destructive'),
            ),
            const FilledButton(onPressed: null, child: Text('Disabled')),
          ]),
          section('Fields', [
            Labeled(
              label: 'Text',
              child: TextFormField(
                decoration: const InputDecoration(hintText: 'e.g. Portra 400'),
              ),
            ),
            Labeled(
              label: 'With an error',
              child: TextFormField(
                initialValue: '0',
                decoration: const InputDecoration(
                  errorText: 'Enter a number from 1 to 100',
                ),
              ),
            ),
            Labeled(
              label: 'Select',
              child: AppSelect<String>(
                initialValue: 'c41',
                decoration: const InputDecoration(hintText: 'Choose process'),
                items: const [
                  DropdownMenuItem(value: 'c41', child: Text('C-41')),
                  DropdownMenuItem(value: 'e6', child: Text('E-6')),
                ],
                onChanged: (_) {},
              ),
            ),
            DateField(
              label: 'Date',
              value: '2026-12-30',
              today: DateTime(2026, 12, 30),
              onChanged: (_) {},
            ),
            Labeled(
              label: 'Textarea',
              child: TextFormField(
                minLines: 3,
                maxLines: null,
                decoration: const InputDecoration(
                  hintText: 'e.g. Shot in low light',
                ),
              ),
            ),
            CheckboxListTile(
              contentPadding: EdgeInsets.zero,
              controlAffinity: ListTileControlAffinity.leading,
              title: const Text('Checkbox'),
              value: true,
              onChanged: (_) {},
            ),
            RadioGroup<int>(
              groupValue: 1,
              onChanged: (_) {},
              child: const RadioListTile(
                contentPadding: EdgeInsets.zero,
                title: Text('Radio'),
                value: 1,
              ),
            ),
          ]),
          section('Badges', [
            Wrap(
              spacing: Space.sm,
              runSpacing: Space.sm,
              children: [
                for (final (label, tone) in const [
                  ('In stock', BadgeTone.secondary),
                  ('Loaded', BadgeTone.primary),
                  ('Exposed', BadgeTone.warning),
                  ('Sent to lab', BadgeTone.info),
                  ('Developed', BadgeTone.success),
                  ('Discarded', BadgeTone.destructive),
                  ('Digitized', BadgeTone.outline),
                ])
                  AppBadge(label, tone: tone),
              ],
            ),
          ]),
          section('Tabs', const [
            TabBar(
              isScrollable: true,
              tabAlignment: TabAlignment.start,
              tabs: [
                Tab(text: 'Available 3'),
                Tab(text: 'Loaded 1'),
                Tab(text: 'Exposed 0'),
              ],
            ),
          ]),
          section('Card and list row', const [
            Card(
              child: ListTile(
                title: Text('Kodak Portra 400 · 135'),
                subtitle: Text('R-0042 · Nikon FM2'),
                trailing: AppBadge('Loaded', tone: BadgeTone.primary),
              ),
            ),
          ]),
          section('Section and notice', const [
            Section(
              title: 'Roll',
              divided: true,
              children: [ListTile(title: Text('A row'))],
            ),
            Notice(child: Text('Add a camera on the web.')),
            Notice(error: true, child: Text('The roll was not saved.')),
          ]),
          section('Avatar', [
            const UserAvatar(
              SessionUser(
                id: 'ada',
                name: 'Ada Lovelace',
                email: 'ada@example.com',
              ),
            ),
          ]),
          section('Icon tile', [
            IconTile(Icons.photo_camera_outlined, color: Colors.blue),
          ]),
          section('Profile card', [
            ProfileCard(
              const SessionUser(
                id: 'ada',
                name: 'Ada Lovelace',
                email: 'ada@example.com',
              ),
              onTap: () {},
            ),
          ]),
          section('Shell', [
            const BrandAppBar(),
            const PageTitle('Film rolls'),
            LineNavigationBar(
              selectedIndex: 1,
              onDestinationSelected: (_) {},
              destinations: const [
                NavigationDestination(
                  icon: Icon(Icons.home_outlined),
                  label: 'Home',
                ),
                NavigationDestination(
                  icon: Icon(Icons.camera_roll_outlined),
                  label: 'Film rolls',
                ),
              ],
            ),
          ]),
          section('Field row', [
            Section(
              title: 'Film stock',
              divided: true,
              children: [
                const FieldRow(label: 'Box ISO', child: Text('400')),
                FieldRow(
                  label: 'Original film stock',
                  onTap: () {},
                  child: const Text('Kodak Vision3 500T'),
                ),
              ],
            ),
          ]),
          section('Search field', [
            SearchField(controller: TextEditingController(), hint: 'Search'),
          ]),
          section('Empty state', [
            Card(
              child: EmptyState(
                icon: Icons.camera_roll_outlined,
                title: 'No film rolls yet',
                description: 'Add the film you have at home.',
                action: FilledButton(
                  onPressed: () {},
                  child: const Text('Add rolls'),
                ),
              ),
            ),
          ]),
          section('Dialog and toast', [
            OutlinedButton(
              onPressed: () => showDialog<void>(
                context: context,
                builder: (context) => AlertDialog(
                  title: const Text('Leave without saving?'),
                  content: const Text('Your entries will be lost.'),
                  actions: [
                    OutlinedButton(
                      onPressed: () => Navigator.pop(context),
                      child: const Text('Stay'),
                    ),
                    FilledButton(
                      onPressed: () => Navigator.pop(context),
                      child: const Text('Leave'),
                    ),
                  ],
                ),
              ),
              child: const Text('Open dialog'),
            ),
            OutlinedButton(
              onPressed: () => ScaffoldMessenger.of(context)
                  .showSnackBar(const SnackBar(content: Text('Roll loaded'))),
              child: const Text('Show toast'),
            ),
          ]),
        ],
      ),
    );
  }
}
