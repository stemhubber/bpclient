// One error form for the app and the server: { code, message, details }
// (pilot architecture, section 5). The codes with their own screens are
// MENU_CHANGED, SHOP_CLOSED, AREA_CLOSED, ORDER_MOVED, WRONG_CODE and
// TOO_MANY_ORDERS.
export class DomainError extends Error {
  constructor(code, message, details = null) {
    super(message);
    this.name = "DomainError";
    this.code = code;
    this.details = details;
  }

  toJSON() {
    return { code: this.code, message: this.message, details: this.details };
  }
}

export function fail(code, message, details = null) {
  throw new DomainError(code, message, details);
}
