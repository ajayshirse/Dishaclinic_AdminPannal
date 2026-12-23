/* =====================================================================
   SITE SETTINGS - edit here once, every page updates (header, top bar, footer,
   floating WhatsApp/Call buttons, booking slots).
   Rendered by assets/js/layout.js and assets/js/main.js.
   ===================================================================== */
window.SITE = {
  /* Brand */
  name: "DISHA Advanced Surgical & Laser Piles Clinic",  // full clinic name (alt text, aria labels, copyright)
  short: "DISHA",  // logo main word
  subtitle: "Advanced Surgical & Laser Piles Clinic",  // logo small line
  about: "Journey towards better life. Advanced laser piles and laparoscopic surgery in Pune by Dr. Abhijeet Suresh Shinde.",  // footer intro text

  /* Contact */
  phone: "+919766815782",  // used in tel: links
  phoneDisplay: "+91 97668 15782",  // shown on screen
  whatsapp: "919766815782",  // country code + number, no + sign
  waText: "Hello, I would like to enquire",  // pre-filled WhatsApp message
  email: "surgeon@dishasurgicalclinic.com",
  address: "1st Floor, OPD No. 2, Survey No. 22/2, Ganga Altus, F Building, Cherry Life, Near Manipal Hospital, Thite Nagar, Kharadi, Pune, Maharashtra 411014",
  hours: "Daily: 10:00 AM – 9:00 PM",
  callAhead: "Call ahead for appointments",
  year: 2026,  // copyright year in footer

  /* Social Media Links */
  social: [
    {
      label: 'facebook',
      url: 'https://www.facebook.com/DishaAdvancedSurgicalandLaserPilesClinic'
    },
    {
      label: 'instagram',
      url: 'https://www.instagram.com/dishasurgicalclinic/'
    },
    {
      label: 'linkedin',
      url: 'https://www.linkedin.com/company/disha-advanced-surgical-and-laser-piles-clinic/'
    },
    {
      label: 'youtube',
      url: 'https://youtube.com/@dishasurgicalclinic'
    }
  ],
  /* Booking form */
  slots: ["10:00 AM", "11:00 AM", "12:00 PM", "01:00 PM", "02:00 PM", "03:00 PM", "04:00 PM", "05:00 PM", "06:00 PM", "07:00 PM", "08:00 PM"],  // appointment time slots
  closedDays: [],  // weekday numbers 0=Sun ... 6=Sat that are closed

  /* Header "Services" dropdown (7 core services). Footer labels still come from serviceGroups below. */
  menuServices: [
    { slug: "piles-treatment-specialist-kharadi-pune", label: "Piles (Haemorrhoids)" },
    { slug: "fissure-treatment-specialist-kharadi-pune", label: "Fissure in Ano" },
    { slug: "fistula-treatment-specialist-kharadi-pune", label: "Fistula in Ano" },
    { slug: "pilonidal-sinus-treatment-specialist-kharadi-pune", label: "Pilonidal Sinus" },
    { slug: "hernia-surgery-specialist-kharadi-pune", label: "Hernia" },
    { slug: "appendix-surgery-specialist-kharadi-pune", label: "Appendix" },
    { slug: "gallbladder-stone-surgery-specialist-kharadi-pune", label: "Gallbladder" },
  ],

  /* Services menu (header dropdown). To add a service: copy a services/<folder>/, then add one line here. */
  serviceGroups: [
    {
      title: "Anorectal Surgeries", items: [
        { slug: "piles-treatment-specialist-kharadi-pune", label: "Piles (Haemorrhoid) Treatment" },
        { slug: "fissure-treatment-specialist-kharadi-pune", label: "Anal Fissure Treatment" },
        { slug: "fistula-treatment-specialist-kharadi-pune", label: "Anal Fistula Treatment" },
        { slug: "pilonidal-sinus-treatment-specialist-kharadi-pune", label: "Pilonidal Sinus Treatment" },
      ]
    },
    {
      title: "Laparoscopic & Abdominal Surgeries", items: [
        { slug: "gallbladder-stone-surgery-specialist-kharadi-pune", label: "Gallbladder Stone Surgery" },
        { slug: "hernia-surgery-specialist-kharadi-pune", label: "Hernia Repair Surgery" },
        { slug: "appendix-surgery-specialist-kharadi-pune", label: "Appendix Surgery" },
      ]
    },
  ],

  /* Services shown in the footer (slugs from the list above) */
  footerServices: [
    "piles-treatment-specialist-kharadi-pune",
    "fissure-treatment-specialist-kharadi-pune",
    "fistula-treatment-specialist-kharadi-pune",
    "gallbladder-stone-surgery-specialist-kharadi-pune",
    "hernia-surgery-specialist-kharadi-pune",
    "appendix-surgery-specialist-kharadi-pune",
  ]
};
