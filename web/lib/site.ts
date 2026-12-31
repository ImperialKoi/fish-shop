/** The public address, used for links search engines read. */
export const SITE = (process.env.SITE_URL || 'https://reefshops.com').replace(/\/$/, '');
export const CHECKOUT = process.env.NEXT_PUBLIC_CHECKOUT === 'on';
