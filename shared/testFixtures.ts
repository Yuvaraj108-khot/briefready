import { TO_BE_CONFIRMED, type Result } from "./schema.ts";

export interface SampleRequest {
  id: string;
  title: string;
  channel: "Email" | "DM" | "WhatsApp" | "Chat" | "Note";
  text: string;
  expected: Result;
}

/**
 * Primary sample from the VaultX spec plus 9 varied client requests.
 * Every quote in `expected` is copied verbatim from its `text`,
 * and every category appears at least once in each `expected.items`.
 */
export const SAMPLE_REQUESTS: readonly SampleRequest[] = [
  {
    id: "bakery-website",
    title: "Bakery website",
    channel: "Email",
    text: "Hi! We need a modern website for our bakery, with our menu and a contact form. Need it ASAP.",
    expected: {
      summary: "A website for a bakery featuring a menu and a contact form.",
      items: [
        {
          id: "bakery-pages",
          category: "pages",
          label: "Menu section or page",
          status: "confirmed",
          quote: "with our menu",
          value: "Include the bakery menu",
          question: null,
        },
        {
          id: "bakery-features",
          category: "features",
          label: "Contact form",
          status: "confirmed",
          quote: "a contact form",
          value: "Include a contact form",
          question: null,
        },
        {
          id: "bakery-style",
          category: "style",
          label: "Visual style",
          status: "unclear",
          quote: "modern website",
          value: TO_BE_CONFIRMED,
          question:
            'What does "modern" look like to you? Can you share 2–3 websites you like?',
        },
        {
          id: "bakery-deadline",
          category: "deadline",
          label: "Launch deadline",
          status: "unclear",
          quote: "Need it ASAP.",
          value: TO_BE_CONFIRMED,
          question: "What specific launch date or week are you aiming for?",
        },
        {
          id: "bakery-content",
          category: "content",
          label: "Copy, photos, and menu items",
          status: "missing",
          quote: null,
          value: TO_BE_CONFIRMED,
          question:
            "Will you provide the menu text, pricing, photos, and logo, and when will they be ready?",
        },
        {
          id: "bakery-done",
          category: "done_criteria",
          label: "Definition of done",
          status: "missing",
          quote: null,
          value: TO_BE_CONFIRMED,
          question:
            "What needs to be working and signed off for you to consider this project complete?",
        },
      ],
    },
  },
  {
    id: "photo-portfolio",
    title: "Photographer portfolio",
    channel: "DM",
    text: "Hey, I'm a wedding photographer and want a 3-page portfolio: Home, Galleries, and Booking. I already have 40 edited photos and short bios ready in Drive. Keep the vibe clean and warm.",
    expected: {
      summary:
        "A 3-page wedding photographer portfolio with Home, Galleries, and Booking pages using 40 edited photos and short bios already prepared in Drive.",
      items: [
        {
          id: "photo-pages",
          category: "pages",
          label: "Portfolio pages",
          status: "confirmed",
          quote: "a 3-page portfolio: Home, Galleries, and Booking.",
          value: "3 pages: Home, Galleries, and Booking",
          question: null,
        },
        {
          id: "photo-features",
          category: "features",
          label: "Booking flow",
          status: "unclear",
          quote: "Booking",
          value: TO_BE_CONFIRMED,
          question:
            "Should Booking be a simple inquiry form, a live calendar embed, or include payments?",
        },
        {
          id: "photo-content",
          category: "content",
          label: "Photos and bio copy",
          status: "confirmed",
          quote: "I already have 40 edited photos and short bios ready in Drive.",
          value: "40 edited photos and short bios are ready in Drive",
          question: null,
        },
        {
          id: "photo-style",
          category: "style",
          label: "Visual direction",
          status: "unclear",
          quote: "clean and warm",
          value: TO_BE_CONFIRMED,
          question:
            "Which fonts, colours, or reference sites match the clean and warm feel you want?",
        },
        {
          id: "photo-deadline",
          category: "deadline",
          label: "Launch deadline",
          status: "missing",
          quote: null,
          value: TO_BE_CONFIRMED,
          question: "When do you need the portfolio live?",
        },
        {
          id: "photo-done",
          category: "done_criteria",
          label: "Definition of done",
          status: "missing",
          quote: null,
          value: TO_BE_CONFIRMED,
          question:
            "What checks or approvals will confirm the portfolio is finished?",
        },
      ],
    },
  },
  {
    id: "saas-landing",
    title: "SaaS waitlist landing page",
    channel: "Email",
    text: "We are launching our invoicing app on May 15 and need a single landing page with an email waitlist signup and a 3-tier pricing table. Done means the page is live on our domain, mobile responsive, and waitlist emails save to ConvertKit. Brand guidelines and copy doc are attached next Tuesday.",
    expected: {
      summary:
        "A single landing page for an invoicing app launching May 15 with an email waitlist signup saving to ConvertKit, a 3-tier pricing table, and mobile responsiveness on the client's domain.",
      items: [
        {
          id: "saas-pages",
          category: "pages",
          label: "Page count",
          status: "confirmed",
          quote: "a single landing page",
          value: "Single landing page",
          question: null,
        },
        {
          id: "saas-features-waitlist",
          category: "features",
          label: "Email waitlist signup",
          status: "confirmed",
          quote: "an email waitlist signup",
          value: "Email waitlist signup saving to ConvertKit",
          question: null,
        },
        {
          id: "saas-features-pricing",
          category: "features",
          label: "Pricing table",
          status: "confirmed",
          quote: "a 3-tier pricing table",
          value: "3-tier pricing table",
          question: null,
        },
        {
          id: "saas-content",
          category: "content",
          label: "Brand guidelines and copy",
          status: "confirmed",
          quote: "Brand guidelines and copy doc are attached next Tuesday.",
          value: "Client will send brand guidelines and copy doc next Tuesday",
          question: null,
        },
        {
          id: "saas-style",
          category: "style",
          label: "Visual style",
          status: "missing",
          quote: null,
          value: TO_BE_CONFIRMED,
          question:
            "Will the brand guidelines cover colours, typography, and imagery, or do you want style direction proposed?",
        },
        {
          id: "saas-deadline",
          category: "deadline",
          label: "Launch date",
          status: "confirmed",
          quote: "launching our invoicing app on May 15",
          value: "May 15",
          question: null,
        },
        {
          id: "saas-done",
          category: "done_criteria",
          label: "Launch acceptance criteria",
          status: "confirmed",
          quote:
            "Done means the page is live on our domain, mobile responsive, and waitlist emails save to ConvertKit.",
          value:
            "Live on client domain, mobile responsive, and waitlist emails saving to ConvertKit",
          question: null,
        },
      ],
    },
  },
  {
    id: "tutor-microsite",
    title: "Math tutor page",
    channel: "WhatsApp",
    text: "Need something simple for my math tutoring business. Parents should see my rates and message me on WhatsApp. Maybe a blog later?",
    expected: {
      summary:
        "A website for a math tutoring business showing rates and a way to message on WhatsApp.",
      items: [
        {
          id: "tutor-pages",
          category: "pages",
          label: "Rates page or section",
          status: "confirmed",
          quote: "Parents should see my rates",
          value: "Display tutoring rates",
          question: null,
        },
        {
          id: "tutor-features-wa",
          category: "features",
          label: "WhatsApp contact",
          status: "confirmed",
          quote: "message me on WhatsApp",
          value: "Link or button to message on WhatsApp",
          question: null,
        },
        {
          id: "tutor-features-blog",
          category: "features",
          label: "Optional blog",
          status: "unclear",
          quote: "Maybe a blog later?",
          value: TO_BE_CONFIRMED,
          question:
            "Is the blog out of scope for phase 1, or should we plan a template for it now?",
        },
        {
          id: "tutor-style",
          category: "style",
          label: "Visual style",
          status: "unclear",
          quote: "something simple",
          value: TO_BE_CONFIRMED,
          question:
            "What does simple mean for you visually—any colours, tone, or example sites you prefer?",
        },
        {
          id: "tutor-content",
          category: "content",
          label: "Rates and bio text",
          status: "missing",
          quote: null,
          value: TO_BE_CONFIRMED,
          question:
            "Will you share your exact rates, subjects, qualifications, and WhatsApp number?",
        },
        {
          id: "tutor-deadline",
          category: "deadline",
          label: "Target date",
          status: "missing",
          quote: null,
          value: TO_BE_CONFIRMED,
          question: "When would you like this ready for parents to visit?",
        },
        {
          id: "tutor-done",
          category: "done_criteria",
          label: "Definition of done",
          status: "missing",
          quote: null,
          value: TO_BE_CONFIRMED,
          question: "How will you know the site is ready to launch?",
        },
      ],
    },
  },
  {
    id: "community-event",
    title: "Charity 5K event site",
    channel: "Email",
    text: "Our neighbourhood 5K run is on October 12. We need a site with event info, route map, FAQ, and sponsor logos. People must be able to register via our existing Eventbrite link. Colours are navy #1B2A4A and orange #E86A28. Final review happens with the board on September 20.",
    expected: {
      summary:
        "An event site for a neighbourhood 5K run on October 12 with event info, route map, FAQ, sponsor logos, and registration via an existing Eventbrite link, using navy #1B2A4A and orange #E86A28, with board review on September 20.",
      items: [
        {
          id: "event-pages",
          category: "pages",
          label: "Event sections/pages",
          status: "confirmed",
          quote: "event info, route map, FAQ, and sponsor logos.",
          value: "Event info, route map, FAQ, and sponsor logos",
          question: null,
        },
        {
          id: "event-features",
          category: "features",
          label: "Eventbrite registration link",
          status: "confirmed",
          quote: "register via our existing Eventbrite link.",
          value: "Link out to the existing Eventbrite registration page",
          question: null,
        },
        {
          id: "event-content",
          category: "content",
          label: "Route map, FAQ, and logos",
          status: "missing",
          quote: null,
          value: TO_BE_CONFIRMED,
          question:
            "When can you send the route map file, FAQ text, event schedule, and sponsor logo pack?",
        },
        {
          id: "event-style",
          category: "style",
          label: "Brand colours",
          status: "confirmed",
          quote: "Colours are navy #1B2A4A and orange #E86A28.",
          value: "Navy #1B2A4A and orange #E86A28",
          question: null,
        },
        {
          id: "event-deadline",
          category: "deadline",
          label: "Event and review dates",
          status: "confirmed",
          quote:
            "Our neighbourhood 5K run is on October 12.",
          value: "Event on October 12 (board review on September 20)",
          question: null,
        },
        {
          id: "event-done",
          category: "done_criteria",
          label: "Approval milestone",
          status: "confirmed",
          quote: "Final review happens with the board on September 20.",
          value: "Board final review on September 20",
          question: null,
        },
      ],
    },
  },
  {
    id: "dental-redesign",
    title: "Dental clinic redesign",
    channel: "Email",
    text: "Our clinic site feels outdated and isn't getting calls. We want a fresh redesign before next quarter with service pages and online appointment requests. Please reuse our current logo and doctor headshots.",
    expected: {
      summary:
        "A redesign of a dental clinic site featuring service pages and online appointment requests, reusing the current logo and doctor headshots.",
      items: [
        {
          id: "dental-pages",
          category: "pages",
          label: "Service pages",
          status: "unclear",
          quote: "with service pages",
          value: TO_BE_CONFIRMED,
          question:
            "Which exact services need their own page, and should Home, About, and Contact be included too?",
        },
        {
          id: "dental-features",
          category: "features",
          label: "Online appointment requests",
          status: "unclear",
          quote: "online appointment requests",
          value: TO_BE_CONFIRMED,
          question:
            "Do you need a simple request form that emails the front desk, or integration with booking software?",
        },
        {
          id: "dental-content",
          category: "content",
          label: "Logo and headshots",
          status: "confirmed",
          quote: "reuse our current logo and doctor headshots.",
          value: "Reuse existing logo and doctor headshots",
          question: null,
        },
        {
          id: "dental-style",
          category: "style",
          label: "Visual direction",
          status: "unclear",
          quote: "fresh redesign",
          value: TO_BE_CONFIRMED,
          question:
            "What feels outdated today, and what examples show the fresh direction you want?",
        },
        {
          id: "dental-deadline",
          category: "deadline",
          label: "Target launch window",
          status: "unclear",
          quote: "before next quarter",
          value: TO_BE_CONFIRMED,
          question: "Which exact date is your hard cutoff before next quarter?",
        },
        {
          id: "dental-done",
          category: "done_criteria",
          label: "Definition of done",
          status: "missing",
          quote: null,
          value: TO_BE_CONFIRMED,
          question:
            "Besides going live, what measurable criteria confirm the redesign is accepted?",
        },
      ],
    },
  },
  {
    id: "coffee-shop-refresh",
    title: "Coffee roaster shop tweaks",
    channel: "Chat",
    text: "Quick job: update our Shopify product page layout so grind size is easier to pick, and fix the mobile header overlap. Should look premium like our packaging. Need it before the holiday rush.",
    expected: {
      summary:
        "Updates to a Shopify store to make grind size easier to pick on product pages and fix the mobile header overlap.",
      items: [
        {
          id: "coffee-pages",
          category: "pages",
          label: "Product page and mobile header",
          status: "confirmed",
          quote:
            "update our Shopify product page layout",
          value: "Shopify product page layout and site mobile header",
          question: null,
        },
        {
          id: "coffee-features",
          category: "features",
          label: "Grind size selector and header fix",
          status: "confirmed",
          quote:
            "so grind size is easier to pick, and fix the mobile header overlap.",
          value: "Improved grind size selector and fix for mobile header overlap",
          question: null,
        },
        {
          id: "coffee-content",
          category: "content",
          label: "Packaging references and copy",
          status: "missing",
          quote: null,
          value: TO_BE_CONFIRMED,
          question:
            "Can you send photos of the packaging and confirm whether any product copy or labels change?",
        },
        {
          id: "coffee-style",
          category: "style",
          label: "Visual feel",
          status: "unclear",
          quote: "look premium like our packaging.",
          value: TO_BE_CONFIRMED,
          question:
            "Which packaging elements (colours, fonts, spacing) should carry over to the product page?",
        },
        {
          id: "coffee-deadline",
          category: "deadline",
          label: "Launch deadline",
          status: "unclear",
          quote: "before the holiday rush.",
          value: TO_BE_CONFIRMED,
          question: "What exact date does your holiday rush start?",
        },
        {
          id: "coffee-done",
          category: "done_criteria",
          label: "Verification devices and sign-off",
          status: "missing",
          quote: null,
          value: TO_BE_CONFIRMED,
          question:
            "Which mobile devices and browsers should we test on before you approve the fix?",
        },
      ],
    },
  },
  {
    id: "podcast-hub",
    title: "Podcast website",
    channel: "DM",
    text: "Launching a weekly history podcast! Need a site where people can listen to episodes, read transcripts, and subscribe on Apple/Spotify. I'll send the cover art later. Make it stand out!",
    expected: {
      summary:
        "A website for a weekly history podcast where visitors can listen to episodes, read transcripts, and subscribe on Apple/Spotify.",
      items: [
        {
          id: "podcast-pages",
          category: "pages",
          label: "Episode pages or listing",
          status: "unclear",
          quote: "listen to episodes, read transcripts",
          value: TO_BE_CONFIRMED,
          question:
            "Should each episode have its own page with audio and transcript, or live on one scrolling page?",
        },
        {
          id: "podcast-features",
          category: "features",
          label: "Audio player, transcripts, subscribe links",
          status: "confirmed",
          quote:
            "listen to episodes, read transcripts, and subscribe on Apple/Spotify.",
          value:
            "Episode audio playback, readable transcripts, and Apple/Spotify subscribe links",
          question: null,
        },
        {
          id: "podcast-content",
          category: "content",
          label: "Cover art and transcripts",
          status: "unclear",
          quote: "I'll send the cover art later.",
          value: TO_BE_CONFIRMED,
          question:
            "When will the cover art, pilot episode audio, RSS feed URL, and first transcripts be ready?",
        },
        {
          id: "podcast-style",
          category: "style",
          label: "Visual direction",
          status: "unclear",
          quote: "Make it stand out!",
          value: TO_BE_CONFIRMED,
          question:
            "What kind of visual tone fits your show—editorial, bold, retro, or minimal?",
        },
        {
          id: "podcast-deadline",
          category: "deadline",
          label: "Launch date",
          status: "missing",
          quote: null,
          value: TO_BE_CONFIRMED,
          question: "When does the first episode go live?",
        },
        {
          id: "podcast-done",
          category: "done_criteria",
          label: "Definition of done",
          status: "missing",
          quote: null,
          value: TO_BE_CONFIRMED,
          question:
            "What has to work on launch day for you to sign off on the site?",
        },
      ],
    },
  },
  {
    id: "internal-handbook",
    title: "Startup careers page",
    channel: "Chat",
    text: "Can you build a Careers page for our 12-person startup? List open roles from our Notion table and add an application form with CV upload. Needs to go live by June 3 so our LinkedIn announcement matches. Ready to publish once HR verifies a test submission arrives in their inbox.",
    expected: {
      summary:
        "A Careers page listing open roles from Notion with an application form supporting CV upload, due June 3 and accepted once HR receives a test submission.",
      items: [
        {
          id: "careers-pages",
          category: "pages",
          label: "Careers page",
          status: "confirmed",
          quote: "build a Careers page",
          value: "One Careers page",
          question: null,
        },
        {
          id: "careers-features-roles",
          category: "features",
          label: "Notion role listing",
          status: "confirmed",
          quote: "List open roles from our Notion table",
          value: "Display open roles from the client's Notion table",
          question: null,
        },
        {
          id: "careers-features-form",
          category: "features",
          label: "Application form with CV upload",
          status: "confirmed",
          quote: "an application form with CV upload.",
          value: "Application form supporting CV file upload",
          question: null,
        },
        {
          id: "careers-content",
          category: "content",
          label: "Company copy and role data",
          status: "missing",
          quote: null,
          value: TO_BE_CONFIRMED,
          question:
            "Will you provide the Notion table access, intro copy, perks, and team photos?",
        },
        {
          id: "careers-style",
          category: "style",
          label: "Visual style",
          status: "missing",
          quote: null,
          value: TO_BE_CONFIRMED,
          question:
            "Should this match an existing brand site, or do you have style references to follow?",
        },
        {
          id: "careers-deadline",
          category: "deadline",
          label: "Go-live date",
          status: "confirmed",
          quote: "Needs to go live by June 3",
          value: "June 3",
          question: null,
        },
        {
          id: "careers-done",
          category: "done_criteria",
          label: "HR test acceptance",
          status: "confirmed",
          quote:
            "Ready to publish once HR verifies a test submission arrives in their inbox.",
          value: "HR confirms a test application email arrives in their inbox",
          question: null,
        },
      ],
    },
  },
  {
    id: "cafe-voice-note",
    title: "Quick cafe flyer-to-web",
    channel: "Note",
    text: "Just put our cafe opening hours, address, and Instagram link online. One page is enough.",
    expected: {
      summary:
        "A one-page website displaying a cafe's opening hours, address, and Instagram link.",
      items: [
        {
          id: "cafe-pages",
          category: "pages",
          label: "Page count",
          status: "confirmed",
          quote: "One page is enough.",
          value: "One page",
          question: null,
        },
        {
          id: "cafe-features",
          category: "features",
          label: "Instagram link",
          status: "confirmed",
          quote: "Instagram link",
          value: "Include link to the cafe Instagram account",
          question: null,
        },
        {
          id: "cafe-content",
          category: "content",
          label: "Hours, address, and handle",
          status: "missing",
          quote: null,
          value: TO_BE_CONFIRMED,
          question:
            "Please share the exact opening hours, street address, Instagram handle, and any logo or photos.",
        },
        {
          id: "cafe-style",
          category: "style",
          label: "Visual style",
          status: "missing",
          quote: null,
          value: TO_BE_CONFIRMED,
          question:
            "Do you have cafe colours, a logo, or fonts you want used on the page?",
        },
        {
          id: "cafe-deadline",
          category: "deadline",
          label: "Target date",
          status: "missing",
          quote: null,
          value: TO_BE_CONFIRMED,
          question: "When would you like this one-page site live?",
        },
        {
          id: "cafe-done",
          category: "done_criteria",
          label: "Definition of done",
          status: "missing",
          quote: null,
          value: TO_BE_CONFIRMED,
          question:
            "Should it be live on a custom domain you already own to be considered finished?",
        },
      ],
    },
  },
];

export const DEFAULT_SAMPLE = SAMPLE_REQUESTS[0];

/**
 * Sample client reply paired with the default bakery request so teams can
 * demonstrate the "Paste client reply" flow even while running MOCK=true.
 */
export const DEMO_BAKERY_REPLY =
  "We need it live by May 20. For style, warm cream tones with big bread photos—friendly neighbourhood bakery, not corporate. I'll send the menu spreadsheet and 15 photos on Monday. Done means our menu, prices, and contact form work on phones and test emails arrive at orders@sweetcrumb.example.";

export const DEMO_BAKERY_FOLLOWUP_RESULT: Result = {
  summary:
    "A website for a bakery featuring a menu and a contact form, styled in warm cream tones with big bread photos, launching May 20 once mobile checks and test emails to orders@sweetcrumb.example pass. Menu spreadsheet and 15 photos arrive Monday.",
  items: [
    {
      id: "bakery-pages",
      category: "pages",
      label: "Menu section or page",
      status: "confirmed",
      quote: "with our menu",
      value: "Include the bakery menu",
      question: null,
    },
    {
      id: "bakery-features",
      category: "features",
      label: "Contact form",
      status: "confirmed",
      quote: "a contact form",
      value: "Include a contact form sending to orders@sweetcrumb.example",
      question: null,
    },
    {
      id: "bakery-style",
      category: "style",
      label: "Visual style",
      status: "confirmed",
      quote:
        "warm cream tones with big bread photos—friendly neighbourhood bakery, not corporate.",
      value: "Warm cream tones, big bread photos, friendly neighbourhood feel",
      question: null,
    },
    {
      id: "bakery-deadline",
      category: "deadline",
      label: "Launch deadline",
      status: "confirmed",
      quote: "We need it live by May 20.",
      value: "May 20",
      question: null,
    },
    {
      id: "bakery-content",
      category: "content",
      label: "Copy, photos, and menu items",
      status: "confirmed",
      quote: "I'll send the menu spreadsheet and 15 photos on Monday.",
      value: "Client sending menu spreadsheet and 15 photos on Monday",
      question: null,
    },
    {
      id: "bakery-done",
      category: "done_criteria",
      label: "Definition of done",
      status: "confirmed",
      quote:
        "Done means our menu, prices, and contact form work on phones and test emails arrive at orders@sweetcrumb.example.",
      value:
        "Menu, prices, and contact form work on phones; test emails arrive at orders@sweetcrumb.example",
      question: null,
    },
  ],
};

