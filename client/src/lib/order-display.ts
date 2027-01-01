/** Demo orders use a GS-DEMO- prefix in the database; hide it from the console UI. */
export const displayOrderNumber = (orderNumber: string): string =>
  orderNumber.replace(/^GS-DEMO-/, 'GS-');
