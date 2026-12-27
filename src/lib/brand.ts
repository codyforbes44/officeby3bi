/** Official parent identity; customer mailbox addresses remain user-owned. */
export const BRAND = {
  name: "Ʒʙɪ (3BI)",
  website: "https://3bi.io",
  localWebsite: "https://durant.3bi.io",
  appWebsite: "https://officeby3bi.lovable.app",
  bookMeWebsite: "https://bookme.bet",
  supportEmail: "support@3bi.io",
  systemEmail: "x@3bi.io",
  phone: "580-217-8444",
  phoneIntl: "+1 580-217-8444",
  headquarters: "Headquartered in Durant, Oklahoma, USA",
  telephone: "+15802178444",
  callHref: "tel:+15802178444",
  smsHref: "sms:+15802178444",
  location: "Durant, OK",
  serviceArea: "Worldwide",
  description: "Mail, Calendar, Drive, Meets and Maps on your own domain for independent professionals and small businesses in the US and around the world.",
} as const;

export const parentOrganization = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": `${BRAND.website}/#organization`,
  name: BRAND.name,
  alternateName: "3BI",
  url: BRAND.website,
  description: BRAND.description,
  email: BRAND.supportEmail,
  telephone: BRAND.telephone,
  address: { "@type": "PostalAddress", addressLocality: "Durant", addressRegion: "OK", addressCountry: "US" },
  areaServed: "Worldwide",
  contactPoint: { "@type": "ContactPoint", contactType: "customer support", telephone: BRAND.telephone, email: BRAND.supportEmail, availableLanguage: "English" },
};