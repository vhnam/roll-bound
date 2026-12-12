import { Button } from '@roll-bound/ui/components/button';

/** A change or deletion without an answer yet, kept in its row until it is settled. */
export type RowNoteValue = {
  text: string;
  /** Not even readable: the star and the menu are off until a check can. */
  isBlocked: boolean;
  checkAgain: () => void;
};

export function RowNote({ note }: { note: RowNoteValue | undefined }) {
  if (!note) return null;
  return (
    <span className="flex items-center gap-2 text-xs text-muted-foreground">
      {note.text}
      <Button variant="link" size="sm" onClick={note.checkAgain}>
        Check again
      </Button>
    </span>
  );
}
