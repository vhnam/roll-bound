import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@roll-bound/ui/components/table';

import preview from '../../.storybook/preview';

const meta = preview.meta({
  title: 'UI/Table',
  component: Table,
  parameters: { layout: 'padded' },
  tags: ['autodocs'],
});

const LENSES = [
  {
    title: 'Nikkor 50mm f/1.8',
    focal: '50 mm',
    aperture: 'f/1.8',
    mount: 'Nikon F',
  },
  {
    title: 'Summicron 35mm f/2',
    focal: '35 mm',
    aperture: 'f/2',
    mount: 'Leica M',
  },
  {
    title: 'FD 35-70mm f/3.5-4.5',
    focal: '35–70 mm',
    aperture: 'f/3.5–4.5',
    mount: 'Canon FD',
  },
];

export const Default = meta.story({
  render: () => (
    <Table>
      <TableCaption>Your lenses.</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>Lens</TableHead>
          <TableHead>Focal length</TableHead>
          <TableHead>Max aperture</TableHead>
          <TableHead>Mount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {LENSES.map((lens) => (
          <TableRow key={lens.title}>
            <TableCell className="font-medium">{lens.title}</TableCell>
            <TableCell>{lens.focal}</TableCell>
            <TableCell>{lens.aperture}</TableCell>
            <TableCell>{lens.mount}</TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell colSpan={3}>Total</TableCell>
          <TableCell>{LENSES.length} lenses</TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  ),
});
