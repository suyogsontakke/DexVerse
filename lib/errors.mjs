// One error type for everything the user should see.
// code = for our code, status = HTTP number, message = plain words for the user.
export class ScanError extends Error {
  constructor(code, status, message) {
    super(message);
    this.code = code;
    this.status = status;
  }
}
