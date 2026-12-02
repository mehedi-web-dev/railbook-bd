import { Language } from "@/types/railway";

export interface TranslationContent {
  nav: {
    home: string;
    trains: string;
    routes: string;
    about: string;
    contact: string;
    login: string;
    register: string;
    authModalTitle: string;
    authModalDesc: string;
    close: string;
  };
  hero: {
    badge: string;
    title: string;
    titleAccent: string;
    subtitle: string;
    stat1Label: string;
    stat1Value: string;
    stat2Label: string;
    stat2Value: string;
    stat3Label: string;
    stat3Value: string;
  };
  search: {
    heading: string;
    fromLabel: string;
    fromPlaceholder: string;
    toLabel: string;
    toPlaceholder: string;
    swapAria: string;
    dateLabel: string;
    passengersLabel: string;
    passengerSingular: string;
    passengerPlural: string;
    submitButton: string;
    sameStationError: string;
    summaryTitle: string;
    summaryBody: string;
    clearSearch: string;
  };
  routes: {
    eyebrow: string;
    title: string;
    subtitle: string;
    distanceLabel: string;
    durationLabel: string;
    trainsPerDay: string;
    fromFare: string;
    selectRoute: string;
  };
  trains: {
    eyebrow: string;
    title: string;
    subtitle: string;
    departure: string;
    arrival: string;
    offDay: string;
    classesLabel: string;
    scheduleNote: string;
    filterReset: string;
  };
  whyChoose: {
    eyebrow: string;
    title: string;
    subtitle: string;
    items: {
      title: string;
      description: string;
    }[];
  };
  howItWorks: {
    eyebrow: string;
    title: string;
    subtitle: string;
    steps: {
      step: string;
      title: string;
      description: string;
    }[];
  };
  cta: {
    title: string;
    subtitle: string;
    primaryButton: string;
    secondaryButton: string;
  };
  footer: {
    tagline: string;
    quickLinksTitle: string;
    supportTitle: string;
    contactTitle: string;
    supportLinks: { label: string; href: string }[];
    address: string;
    phone: string;
    email: string;
    hours: string;
    copyright: string;
    disclaimer: string;
  };
}

export const TRANSLATIONS: Record<Language, TranslationContent> = {
  en: {
    nav: {
      home: "Home",
      trains: "Trains",
      routes: "Routes",
      about: "About",
      contact: "Contact",
      login: "Login",
      register: "Register",
      authModalTitle: "Passenger Account Portal",
      authModalDesc:
        "Passenger registration and login will be enabled once the booking backend is connected. You can already explore routes, train schedules, and plan your trip below.",
      close: "Close",
    },
    hero: {
      badge: "Bangladesh Railway E-Ticketing",
      title: "Book Your Train Journey",
      titleAccent: "Across Bangladesh",
      subtitle:
        "Search intercity routes, compare train schedules, and plan comfortable rail travel from Dhaka to Chattogram, Cox's Bazar, Sylhet, Rajshahi, and beyond.",
      stat1Value: "Intercity",
      stat1Label: "Nationwide Network",
      stat2Value: "E-Ticket",
      stat2Label: "Paperless Boarding",
      stat3Value: "24/7",
      stat3Label: "Schedule Access",
    },
    search: {
      heading: "Find Your Train",
      fromLabel: "From Station",
      fromPlaceholder: "Select departure station",
      toLabel: "To Station",
      toPlaceholder: "Select destination station",
      swapAria: "Swap departure and destination stations",
      dateLabel: "Journey Date",
      passengersLabel: "Passengers",
      passengerSingular: "Passenger",
      passengerPlural: "Passengers",
      submitButton: "Search Trains",
      sameStationError:
        "Departure and destination stations cannot be the same.",
      summaryTitle: "Route Search Prepared",
      summaryBody:
        "Live seat availability will appear here once the reservation backend is connected. Matching scheduled trains are highlighted below.",
      clearSearch: "Show all trains",
    },
    routes: {
      eyebrow: "Popular Corridors",
      title: "Most Traveled Railway Routes",
      subtitle:
        "Explore high-demand intercity corridors connecting major cities and coastal destinations across Bangladesh.",
      distanceLabel: "km",
      durationLabel: "Est. Time",
      trainsPerDay: "daily trains",
      fromFare: "From",
      selectRoute: "Select Route",
    },
    trains: {
      eyebrow: "Intercity Fleet",
      title: "Featured Trains & Schedules",
      subtitle:
        "Reference departure times, route coverage, and coach classes for flagship Bangladesh Railway intercity services.",
      departure: "Departure",
      arrival: "Arrival",
      offDay: "Off Day",
      classesLabel: "Coach Classes",
      scheduleNote:
        "Timings are standard reference schedules. Live seat inventory will sync after backend integration.",
      filterReset: "Showing matching trains • View all",
    },
    whyChoose: {
      eyebrow: "Built for Travelers",
      title: "Why Choose RailBook BD",
      subtitle:
        "Designed from the ground up to make railway travel planning transparent, fast, and dependable.",
      items: [
        {
          title: "Easy Booking",
          description:
            "Find routes, pick your preferred coach class, and complete your reservation in just a few clear steps.",
        },
        {
          title: "Secure Payments",
          description:
            "Built with bank-grade security standards ready for local mobile wallets, cards, and online banking.",
        },
        {
          title: "Convenient Journey Planning",
          description:
            "Compare departure times, travel durations, and off-days across intercity trains in one place.",
        },
        {
          title: "Responsive Experience",
          description:
            "Book effortlessly from desktop, tablet, or mobile—whether at home or on the way to the station.",
        },
      ],
    },
    howItWorks: {
      eyebrow: "Simple Process",
      title: "How It Works",
      subtitle:
        "Four straightforward steps from planning your route to boarding your train.",
      steps: [
        {
          step: "01",
          title: "Search Train",
          description:
            "Choose your departure station, destination, journey date, and number of passengers.",
        },
        {
          step: "02",
          title: "Select Seats",
          description:
            "Compare coach classes such as Snigdha, AC_B, S_Chair, or Shovon and pick your seats.",
        },
        {
          step: "03",
          title: "Enter Passenger Details",
          description:
            "Provide passenger name, NID or birth certificate info, and contact details.",
        },
        {
          step: "04",
          title: "Confirm Booking",
          description:
            "Complete checkout securely and receive your digital e-ticket ready for boarding.",
        },
      ],
    },
    cta: {
      title: "Ready for a Smoother Rail Journey?",
      subtitle:
        "Start by selecting your route and checking intercity schedules across Bangladesh.",
      primaryButton: "Search Trains Now",
      secondaryButton: "Explore Popular Routes",
    },
    footer: {
      tagline:
        "A modern railway ticket booking and journey planning platform built for passengers across Bangladesh.",
      quickLinksTitle: "Navigation",
      supportTitle: "Passenger Info",
      contactTitle: "Contact",
      supportLinks: [
        { label: "Ticket Guidelines", href: "#how-it-works" },
        { label: "Coach Classes", href: "#trains" },
        { label: "Popular Corridors", href: "#routes" },
        { label: "Why RailBook BD", href: "#about" },
      ],
      address: "Rail Bhaban Area, Dhaka 1000, Bangladesh",
      phone: "+880 131-000-0000",
      email: "support@railbookbd.com",
      hours: "Support: 7:00 AM – 11:00 PM BST",
      copyright: "© 2026 RailBook BD. All rights reserved.",
      disclaimer:
        "Schedule & route information shown for planning. Live ticketing connects via backend.",
    },
  },
  bn: {
    nav: {
      home: "হোম",
      trains: "ট্রেন",
      routes: "রুট",
      about: "আমাদের সম্পর্কে",
      contact: "যোগাযোগ",
      login: "লগইন",
      register: "নিবন্ধন",
      authModalTitle: "যাত্রী অ্যাকাউন্ট পোর্টাল",
      authModalDesc:
        "ব্যাকএন্ড সংযোগ সম্পন্ন হলে যাত্রী নিবন্ধন এবং লগইন চালু হবে। এর আগে আপনি নিচে রুট এবং ট্রেনের সময়সূচী দেখতে পারবেন।",
      close: "বন্ধ করুন",
    },
    hero: {
      badge: "বাংলাদেশ রেলওয়ে ই-টিকিটিং",
      title: "সহজেই বুক করুন আপনার",
      titleAccent: "রেল যাত্রা",
      subtitle:
        "ঢাকা থেকে চট্টগ্রাম, কক্সবাজার, সিলেট, রাজশাহীসহ সারা দেশের আন্তঃনগর ট্রেনের রুট ও সময়সূচী দেখুন এবং স্বাচ্ছন্দ্যে ভ্রমণের পরিকল্পনা করুন।",
      stat1Value: "আন্তঃনগর",
      stat1Label: "দেশব্যাপী নেটওয়ার্ক",
      stat2Value: "ই-টিকিট",
      stat2Label: "কাগজবিহীন যাত্রা",
      stat3Value: "২৪/৭",
      stat3Label: "সময়সূচী তথ্য",
    },
    search: {
      heading: "আপনার ট্রেন খুঁজুন",
      fromLabel: "যাত্রা শুরুর স্টেশন",
      fromPlaceholder: "স্টেশন নির্বাচন করুন",
      toLabel: "গন্তব্য স্টেশন",
      toPlaceholder: "গন্তব্য নির্বাচন করুন",
      swapAria: "স্টেশন অদলবদল করুন",
      dateLabel: "যাত্রার তারিখ",
      passengersLabel: "যাত্রী সংখ্যা",
      passengerSingular: "জন যাত্রী",
      passengerPlural: "জন যাত্রী",
      submitButton: "ট্রেন খুঁজুন",
      sameStationError:
        "যাত্রা শুরুর স্টেশন এবং গন্তব্য স্টেশন একই হতে পারবে না।",
      summaryTitle: "রুট অনুসন্ধান প্রস্তুত",
      summaryBody:
        "বুকিং ব্যাকএন্ড যুক্ত হলে এখানে আসন প্রাপ্যতা দেখা যাবে। নিচে সংশ্লিষ্ট নির্ধারিত ট্রেনগুলো দেখানো হয়েছে।",
      clearSearch: "সব ট্রেন দেখুন",
    },
    routes: {
      eyebrow: "জনপ্রিয় রুটসমূহ",
      title: "সর্বাধিক ব্যবহৃত রেল রুট",
      subtitle:
        "দেশের প্রধান শহর এবং পর্যটন গন্তব্যগুলোর মধ্যে সংযোগকারী জনপ্রিয় আন্তঃনগর রুটগুলো দেখুন।",
      distanceLabel: "কিমি",
      durationLabel: "আনুমানিক সময়",
      trainsPerDay: "টি দৈনিক ট্রেন",
      fromFare: "শুরু",
      selectRoute: "রুট নির্বাচন করুন",
    },
    trains: {
      eyebrow: "আন্তঃনগর বহর",
      title: "উল্লেখযোগ্য ট্রেন ও সময়সূচী",
      subtitle:
        "বাংলাদেশ রেলওয়ের প্রধান আন্তঃনগর ট্রেনগুলোর ছাড়ার সময়, রুট এবং কোচ শ্রেণি দেখুন।",
      departure: "ছাড়ার সময়",
      arrival: "পৌঁছানোর সময়",
      offDay: "সাপ্তাহিক বন্ধ",
      classesLabel: "কোচ শ্রেণি",
      scheduleNote:
        "এখানে প্রদর্শিত সময়সূচী রেফারেন্স হিসেবে দেওয়া হয়েছে। ব্যাকএন্ড যুক্ত হলে লাইভ আসন তথ্য দেখা যাবে।",
      filterReset: "নির্বাচিত ট্রেন দেখানো হচ্ছে • সব দেখুন",
    },
    whyChoose: {
      eyebrow: "যাত্রীদের জন্য নির্মিত",
      title: "কেন RailBook BD বেছে নেবেন",
      subtitle:
        "রেল ভ্রমণের পরিকল্পনা আরও স্বচ্ছ, দ্রুত ও নির্ভরযোগ্য করতে আধুনিক প্রযুক্তিতে তৈরি।",
      items: [
        {
          title: "সহজ বুকিং",
          description:
            "রুট খুঁজুন, পছন্দের কোচ শ্রেণি বেছে নিন এবং কয়েকটি সহজ ধাপে টিকিট নিশ্চিত করুন।",
        },
        {
          title: "নিরাপদ পেমেন্ট",
          description:
            "মোবাইল ওয়ালেট, কার্ড এবং অনলাইন ব্যাংকিংয়ের জন্য আধুনিক নিরাপত্তা মানদণ্ডে প্রস্তুত।",
        },
        {
          title: "সহজ ভ্রমণ পরিকল্পনা",
          description:
            "একই জায়গায় আন্তঃনগর ট্রেনের ছাড়ার সময়, ভ্রমণকাল এবং সাপ্তাহিক বন্ধের দিন তুলনা করুন।",
        },
        {
          title: "সকল ডিভাইসে উপযোগী",
          description:
            "ডেস্কটপ, ট্যাবলেট বা মোবাইল—যেকোনো ডিভাইস থেকে স্বাচ্ছন্দ্যে ব্যবহার করুন।",
        },
      ],
    },
    howItWorks: {
      eyebrow: "সহজ প্রক্রিয়া",
      title: "কীভাবে কাজ করে",
      subtitle:
        "রুট খোঁজা থেকে শুরু করে ট্রেনে ওঠা পর্যন্ত চারটি সহজ ধাপ।",
      steps: [
        {
          step: "০১",
          title: "ট্রেন খুঁজুন",
          description:
            "যাত্রার স্টেশন, গন্তব্য, তারিখ এবং যাত্রী সংখ্যা নির্বাচন করুন।",
        },
        {
          step: "০২",
          title: "আসন নির্বাচন করুন",
          description:
            "স্নিগ্ধা, এসি_বি, শোভন চেয়ার বা শোভন শ্রেণি তুলনা করে পছন্দের আসন বেছে নিন।",
        },
        {
          step: "০৩",
          title: "যাত্রীর তথ্য দিন",
          description:
            "যাত্রীর নাম, জাতীয় পরিচয়পত্র বা জন্মনিবন্ধন তথ্য এবং যোগাযোগের নম্বর দিন।",
        },
        {
          step: "০৪",
          title: "বুকিং নিশ্চিত করুন",
          description:
            "নিরাপদভাবে পেমেন্ট সম্পন্ন করে ডিজিটাল ই-টিকিট সংগ্রহ করুন।",
        },
      ],
    },
    cta: {
      title: "স্বাচ্ছন্দ্যময় রেল ভ্রমণের জন্য প্রস্তুত?",
      subtitle:
        "আপনার রুট নির্বাচন করে সারা দেশের আন্তঃনগর ট্রেনের সময়সূচী দেখে নিন।",
      primaryButton: "এখনই ট্রেন খুঁজুন",
      secondaryButton: "জনপ্রিয় রুট দেখুন",
    },
    footer: {
      tagline:
        "বাংলাদেশের যাত্রীদের জন্য নির্মিত একটি আধুনিক রেলওয়ে টিকিট বুকিং ও ভ্রমণ পরিকল্পনা প্ল্যাটফর্ম।",
      quickLinksTitle: "নেভিগেশন",
      supportTitle: "যাত্রী তথ্য",
      contactTitle: "যোগাযোগ",
      supportLinks: [
        { label: "টিকিট নির্দেশিকা", href: "#how-it-works" },
        { label: "কোচ শ্রেণি", href: "#trains" },
        { label: "জনপ্রিয় রুট", href: "#routes" },
        { label: "কেন RailBook BD", href: "#about" },
      ],
      address: "রেল ভবন এলাকা, ঢাকা ১০০০, বাংলাদেশ",
      phone: "+৮৮০ ১৩১-০০০-০০০০",
      email: "support@railbookbd.com",
      hours: "সহায়তা: সকাল ৭:০০ – রাত ১১:০০",
      copyright: "© ২০২৬ RailBook BD. সর্বস্বত্ব সংরক্ষিত।",
      disclaimer:
        "সময়সূচী ও রুট তথ্য পরিকল্পনার জন্য প্রদর্শিত। ব্যাকএন্ড সংযোগের পর লাইভ টিকিটিং চালু হবে।",
    },
  },
};
