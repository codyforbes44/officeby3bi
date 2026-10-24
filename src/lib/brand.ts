/** Official parent identity; customer mailbox addresses remain user-owned. */
export const BRAND = {
  name: "Ʒʙɪ (3BI)",
  website: "https://3bi.io",
  localWebsite: "https://durant.3bi.io",
  appWebsite: "https://officeby3bi.lovable.app",
  bookMeWebsite: "https://bookme.bet",
  supportEmail: "support@3bi.io",
  systemEmail: "x@3bi.io",
  phone: "580-238-4777",
  telephone: "+15802384777",
  callHref: "tel:+15802384777",
  smsHref: "sms:+15802384777",
  location: "Durant, OK",
  serviceArea: "Bryan County & Texoma region",
  description: "Local AI resources for small businesses and everyday operators, based in Durant, OK, serving Bryan County and the Texoma region.",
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
  areaServed: ["Durant, OK", "Bryan County, OK", "Texoma region"],
  contactPoint: { "@type": "ContactPoint", contactType: "customer support", telephone: BRAND.telephone, email: BRAND.supportEmail, availableLanguage: "English" },
};