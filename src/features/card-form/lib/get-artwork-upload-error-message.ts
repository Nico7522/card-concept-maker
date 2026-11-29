import { HttpErrorResponse } from '@angular/common/http';

// Error codes returned by the API /upload endpoint when the image moderation fails
const MODERATION_ERROR_MESSAGES: Record<string, string> = {
  IMAGE_MODERATION_REJECTED:
    "This image doesn't comply with our content rules and can't be uploaded",
  IMAGE_MODERATION_UNAVAILABLE:
    "The image couldn't be verified, please try again later",
};

/**
 * Message shown to the user when the artwork could not be saved.
 * Moderation errors get a dedicated message, any other error the generic one.
 */
export function getArtworkUploadErrorMessage(error: unknown): string {
  const code =
    error instanceof HttpErrorResponse ? error.error?.code : undefined;
  return (
    (typeof code === 'string' && MODERATION_ERROR_MESSAGES[code]) ||
    'Artwork could not be saved'
  );
}
