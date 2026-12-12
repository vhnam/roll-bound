import type { SessionUser } from '@roll-bound/contracts';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@roll-bound/ui/components/avatar';

/** Up to two initials: "Ada Lovelace" → "AL", "ada" → "A". */
function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]!.toUpperCase())
    .join('');
}

/** The account's picture, or its initials when there is none or it fails to load. */
export function UserAvatar({
  user,
  className,
}: {
  user: SessionUser;
  className?: string;
}) {
  return (
    <Avatar className={className}>
      {/* Google's image host answers 429 instead of the picture when a Referer is sent. */}
      {user.image && (
        <AvatarImage src={user.image} alt="" referrerPolicy="no-referrer" />
      )}
      <AvatarFallback>{initials(user.name)}</AvatarFallback>
    </Avatar>
  );
}
