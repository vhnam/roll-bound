import {
  Alert,
  AlertAction,
  AlertDescription,
} from '@roll-bound/ui/components/alert';
import { Button } from '@roll-bound/ui/components/button';

type ListLoadErrorProps = {
  /** "Couldn't load your cameras." */
  message: string;
  isRetrying: boolean;
  onRetry: () => void;
};

/** A list that failed to load, with Retry. */
export function ListLoadError({
  message,
  isRetrying,
  onRetry,
}: ListLoadErrorProps) {
  return (
    <Alert variant="destructive">
      <AlertDescription>{message}</AlertDescription>
      <AlertAction>
        <Button
          variant="outline"
          size="sm"
          disabled={isRetrying}
          onClick={onRetry}
        >
          {isRetrying ? 'Retrying…' : 'Retry'}
        </Button>
      </AlertAction>
    </Alert>
  );
}
