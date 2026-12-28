export interface SampleRequest {
  id: string;
  title: string;
  channel: "Email" | "DM" | "WhatsApp" | "Chat" | "Note";
  text: string;
}

/**
 * Raw client message examples for the "Try a sample" button.
 * Submitting any sample sends it through the live AI endpoint — no canned results are used at runtime.
 */
export const SAMPLE_REQUESTS: readonly SampleRequest[] = [
  {
    "id": "bakery-website",
    "title": "Bakery website",
    "channel": "Email",
    "text": "Hi! We need a modern website for our bakery, with our menu and a contact form. Need it ASAP."
  },
  {
    "id": "photo-portfolio",
    "title": "Photographer portfolio",
    "channel": "DM",
    "text": "Hey, I'm a wedding photographer and want a 3-page portfolio: Home, Galleries, and Booking. I already have 40 edited photos and short bios ready in Drive. Keep the vibe clean and warm."
  },
  {
    "id": "saas-landing",
    "title": "SaaS waitlist landing page",
    "channel": "Email",
    "text": "We are launching our invoicing app on May 15 and need a single landing page with an email waitlist signup and a 3-tier pricing table. Done means the page is live on our domain, mobile responsive, and waitlist emails save to ConvertKit. Brand guidelines and copy doc are attached next Tuesday."
  },
  {
    "id": "tutor-microsite",
    "title": "Math tutor page",
    "channel": "WhatsApp",
    "text": "Need something simple for my math tutoring business. Parents should see my rates and message me on WhatsApp. Maybe a blog later?"
  },
  {
    "id": "community-event",
    "title": "Charity 5K event site",
    "channel": "Email",
    "text": "Our neighbourhood 5K run is on October 12. We need a site with event info, route map, FAQ, and sponsor logos. People must be able to register via our existing Eventbrite link. Colours are navy #1B2A4A and orange #E86A28. Final review happens with the board on September 20."
  },
  {
    "id": "dental-redesign",
    "title": "Dental clinic redesign",
    "channel": "Email",
    "text": "Our clinic site feels outdated and isn't getting calls. We want a fresh redesign before next quarter with service pages and online appointment requests. Please reuse our current logo and doctor headshots."
  },
  {
    "id": "coffee-shop-refresh",
    "title": "Coffee roaster shop tweaks",
    "channel": "Chat",
    "text": "Quick job: update our Shopify product page layout so grind size is easier to pick, and fix the mobile header overlap. Should look premium like our packaging. Need it before the holiday rush."
  },
  {
    "id": "podcast-hub",
    "title": "Podcast website",
    "channel": "DM",
    "text": "Launching a weekly history podcast! Need a site where people can listen to episodes, read transcripts, and subscribe on Apple/Spotify. I'll send the cover art later. Make it stand out!"
  },
  {
    "id": "internal-handbook",
    "title": "Startup careers page",
    "channel": "Chat",
    "text": "Can you build a Careers page for our 12-person startup? List open roles from our Notion table and add an application form with CV upload. Needs to go live by June 3 so our LinkedIn announcement matches. Ready to publish once HR verifies a test submission arrives in their inbox."
  },
  {
    "id": "cafe-voice-note",
    "title": "Quick cafe flyer-to-web",
    "channel": "Note",
    "text": "Just put our cafe opening hours, address, and Instagram link online. One page is enough."
  }
];

export const DEFAULT_SAMPLE = SAMPLE_REQUESTS[0];

/**
 * Raw example client reply paired with the default bakery request.
 * Sent through the live AI endpoint when submitted.
 */
export const SAMPLE_BAKERY_REPLY = "We need it live by May 20. For style, warm cream tones with big bread photos—friendly neighbourhood bakery, not corporate. I'll send the menu spreadsheet and 15 photos on Monday. Done means our menu, prices, and contact form work on phones and test emails arrive at orders@sweetcrumb.example.";
