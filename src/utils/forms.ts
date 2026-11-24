/**
 * Where the site's forms submit.
 *
 * Two routes exist on purpose, and they are not interchangeable.
 *
 * `QUOTE_ENDPOINT` and `SUBSCRIBE_ENDPOINT` are our own serverless functions.
 * They email the customer back, which Formspree alone could never do, and the
 * subscribe route adds the address to a Resend audience so that the newsletter
 * carries a real unsubscribe link. Both mirror every submission to Formspree
 * while the new path earns its trust.
 *
 * `FORM_ID` is Formspree, still used directly by the three business-marketing
 * forms. Those have no customer confirmation to send, so there is nothing to be
 * gained by moving them before the new endpoints have run in production.
 */
export const FORM_ID = "xrpzrqkg";

export const QUOTE_ENDPOINT = "/api/quote";
export const SUBSCRIBE_ENDPOINT = "/api/subscribe";
