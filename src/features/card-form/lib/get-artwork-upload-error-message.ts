import { HttpErrorResponse } from '@angular/common/http';

// Error codes returned by the API /upload endpoint when the image moderation fails
const MODERATION_ERROR_MESSAGES: Record<string, string> = {
  IMAGE_MODERATION_REJECTED:
    "This image doesn't comply with our content rules and can't be uploaded",
  IMAGE_MODERATION_UNAVAILABLE:
    "The image couldn't be verified, please try again later",
};

// HTTP statuses of the other API errors (they have no error code)
const STATUS_ERROR_MESSAGES: Record<number, string> = {
  // No response at all: server offline, network or CORS error
  0: "The image server can't be reached, please try again later",
  401: 'Your session has expired, please log in again',
  413: 'The image is too large (10 MB max)',
  429: "You've uploaded too many images, please try again later",
};

const DEFAULT_ERROR_MESSAGE = 'Artwork could not be saved';

/**
 * Message shown to the user when the artwork could not be saved.
 * Moderation errors and some HTTP statuses get a dedicated message,
 * any other error (including a Firestore failure) the generic one.
 */
export function getArtworkUploadErrorMessage(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) {
    return DEFAULT_ERROR_MESSAGE;
  }

  const code = error.error?.code;
  return (
    (typeof code === 'string' && MODERATION_ERROR_MESSAGES[code]) ||
    STATUS_ERROR_MESSAGES[error.status] ||
    DEFAULT_ERROR_MESSAGE
  );
}
