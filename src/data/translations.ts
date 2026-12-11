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
  auth: {
    signIn: string;
    createAccount: string;
    fullName: string;
    fullNamePlaceholder: string;
    emailAddress: string;
    emailPlaceholder: string;
    password: string;
    passwordPlaceholder: string;
    confirmPassword: string;
    confirmPasswordPlaceholder: string;
    phoneLabel: string;
    phonePlaceholder: string;
    preferredLanguage: string;
    languageEnglish: string;
    languageBangla: string;
    rememberMe: string;
    forgotPassword: string;
    signOut: string;
    myDashboard: string;
    loginTitle: string;
    loginSubtitle: string;
    noAccount: string;
    haveAccount: string;
    registerTitle: string;
    registerSubtitle: string;
    passwordHint: string;
    showPassword: string;
    hidePassword: string;
    signingIn: string;
    creatingAccount: string;
    registerSuccessTitle: string;
    registerSuccessVerified: string;
    registerSuccessUnverified: string;
    goToDashboard: string;
    goToLogin: string;
    forgotTitle: string;
    forgotSubtitle: string;
    sendResetLink: string;
    sendingRequest: string;
    forgotResponseTitle: string;
    forgotResponseNotice: string;
    backToLogin: string;
    resetTitle: string;
    resetSubtitle: string;
    newPassword: string;
    resetButton: string;
    resettingPassword: string;
    resetSuccess: string;
    missingTokenError: string;
    errors: {
      requiredField: string;
      invalidEmail: string;
      weakPassword: string;
      passwordMismatch: string;
      invalidPhone: string;
      invalidCredentials: string;
      duplicateEmail: string;
      networkError: string;
      expiredSession: string;
      genericError: string;
    };
  };
  dashboard: {
    eyebrow: string;
    welcomePrefix: string;
    subtitle: string;
    profileTitle: string;
    accountTitle: string;
    nameLabel: string;
    emailLabel: string;
    phoneLabel: string;
    notProvided: string;
    languageLabel: string;
    verificationLabel: string;
    verified: string;
    unverified: string;
    roleLabel: string;
    roleUser: string;
    roleAdmin: string;
    accountIdLabel: string;
    bookingSectionTitle: string;
    bookingSectionDesc: string;
    planTripButton: string;
    loadingSession: string;
  };
  searchPage: {
    loadingStations: string;
    noStationsFound: string;
    stationsLoadError: string;
    selectBothStationsError: string;
    pastDateError: string;
    invalidPassengerError: string;
    resultsTitle: string;
    modifySearch: string;
    hideModifySearch: string;
    filtersTitle: string;
    trainTypeLabel: string;
    coachClassLabel: string;
    allTypes: string;
    allClasses: string;
    sortByLabel: string;
    earliestDeparture: string;
    earliestArrival: string;
    shortestDuration: string;
    loadingResults: string;
    noTrainsFound: string;
    noTrainsFoundDesc: string;
    retryButton: string;
    demoDataBadge: string;
    demoNoticeBanner: string;
    verifiedSchedule: string;
    unverifiedSchedule: string;
    overnightBadge: string;
    fareLabel: string;
    fareUnavailable: string;
    seatAvailabilityNotice: string;
    viewCoaches: string;
    hideCoaches: string;
    loadingCoaches: string;
    noCoachesFound: string;
    totalSeatsLabel: string;
    staticInventoryNote: string;
    operatingDaysLabel: string;
    previousPage: string;
    nextPage: string;
    pageLabel: string;
    backToHome: string;
  };
  booking: {
    selectSeatsAndBook: string;
    pageTitle: string;
    pageSubtitle: string;
    selectCoach: string;
    seatMapTitle: string;
    legendAvailable: string;
    legendSelected: string;
    legendHeld: string;
    legendBooked: string;
    selectedSeatsLabel: string;
    maxSeatsHint: string;
    passengerDetailsTitle: string;
    passengerForSeat: string;
    fullName: string;
    age: string;
    gender: string;
    male: string;
    female: string;
    other: string;
    idType: string;
    nid: string;
    birthCert: string;
    passport: string;
    idNumber: string;
    phoneOptional: string;
    confirmHoldButton: string;
    holdingSeats: string;
    holdSuccessTitle: string;
    bookingReference: string;
    holdExpiresIn: string;
    holdExpired: string;
    paymentPhaseNotice: string;
    cancelHold: string;
    cancelling: string;
    bookingCancelled: string;
    noBookingsYet: string;
    loadingBookings: string;
    statusLabel: string;
    seatsLabel: string;
  };
  payment: {
    proceedToPayment: string;
    initiatingPayment: string;
    verifyingPayment: string;
    successTitle: string;
    successSubtitle: string;
    failedTitle: string;
    failedSubtitle: string;
    cancelledTitle: string;
    cancelledSubtitle: string;
    pendingTitle: string;
    pendingSubtitle: string;
    latePaymentNotice: string;
    transactionId: string;
    amountLabel: string;
    methodLabel: string;
    dateLabel: string;
    historyTitle: string;
    historySubtitle: string;
    noTransactions: string;
    loadingTransactions: string;
    refreshStatus: string;
  };
  admin: {
    portalTitle: string;
    forbiddenTitle: string;
    forbiddenDesc: string;
    backToDashboard: string;
    nav: {
      overview: string;
      stations: string;
      trains: string;
      routes: string;
      schedules: string;
      coaches: string;
      seats: string;
      bookings: string;
      tickets: string;
      fares: string;
      payments: string;
      reconciliation: string;
      users: string;
      reports: string;
      auditLogs: string;
    };
    common: {
      addNew: string;
      edit: string;
      save: string;
      cancel: string;
      delete: string;
      active: string;
      inactive: string;
      activate: string;
      deactivate: string;
      searchPlaceholder: string;
      loading: string;
      noRecords: string;
      actions: string;
      status: string;
      confirm: string;
    };
  };
  tickets: {
    myTicketsTitle: string;
    myTicketsSubtitle: string;
    noTickets: string;
    loading: string;
    errorLoad: string;
    ticketRef: string;
    bookingRef: string;
    issuedAt: string;
    passengers: string;
    seats: string;
    viewDetails: string;
    downloadPdf: string;
    printTicket: string;
    verifyOnline: string;
    closeModal: string;
    verifyTitle: string;
    verifyValid: string;
    verifyCancelled: string;
    verifyRefunded: string;
    verifyInvalid: string;
    verifyUnavailable: string;
    disclaimerLabel: string;
    adminTitle: string;
    adminSubtitle: string;
  };
  ai: {
    title: string;
    statusOnline: string;
    launcherLabel: string;
    closeLabel: string;
    welcomeMessage: string;
    suggestedQuestions: string[];
    inputPlaceholder: string;
    sendLabel: string;
    loadingText: string;
    errorText: string;
    retryLabel: string;
    clearLabel: string;
    authRequiredHint: string;
  };
  fares: {
    title: string;
    subtitle: string;
    createDraft: string;
    editDraft: string;
    submitReview: string;
    approve: string;
    reject: string;
    expire: string;
    newVersion: string;
    viewHistory: string;
    sourceEvidence: string;
    noFares: string;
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
    auth: {
      signIn: "Sign In",
      createAccount: "Create Account",
      fullName: "Full Name",
      fullNamePlaceholder: "Enter your full name",
      emailAddress: "Email Address",
      emailPlaceholder: "you@example.com",
      password: "Password",
      passwordPlaceholder: "Enter your password",
      confirmPassword: "Confirm Password",
      confirmPasswordPlaceholder: "Re-enter your password",
      phoneLabel: "Phone Number (Optional)",
      phonePlaceholder: "+880 1700-000000",
      preferredLanguage: "Preferred Language",
      languageEnglish: "English",
      languageBangla: "বাংলা (Bangla)",
      rememberMe: "Keep me signed in",
      forgotPassword: "Forgot Password?",
      signOut: "Sign Out",
      myDashboard: "My Dashboard",
      loginTitle: "Sign In to RailBook BD",
      loginSubtitle:
        "Access your passenger dashboard and manage your upcoming railway journeys.",
      noAccount: "Don't have an account?",
      haveAccount: "Already have an account?",
      registerTitle: "Create Your Passenger Account",
      registerSubtitle:
        "Register once to plan routes, save preferences, and prepare for e-ticketing.",
      passwordHint:
        "At least 8 characters with uppercase, lowercase, and a number.",
      showPassword: "Show password",
      hidePassword: "Hide password",
      signingIn: "Signing in...",
      creatingAccount: "Creating account...",
      registerSuccessTitle: "Account Created Successfully",
      registerSuccessVerified:
        "Your passenger account is ready and email is verified.",
      registerSuccessUnverified:
        "Your passenger account has been created. Email verification is currently pending (unverified).",
      goToDashboard: "Go to My Dashboard",
      goToLogin: "Proceed to Sign In",
      forgotTitle: "Forgot Password?",
      forgotSubtitle:
        "Enter your registered email address to request a password reset.",
      sendResetLink: "Request Password Reset",
      sendingRequest: "Submitting request...",
      forgotResponseTitle: "Reset Request Processed",
      forgotResponseNotice:
        "If an account exists for this email and server SMTP delivery is configured, reset instructions will be sent. If email delivery is not configured on the server, please contact support.",
      backToLogin: "Back to Sign In",
      resetTitle: "Set New Password",
      resetSubtitle: "Choose a strong new password for your RailBook BD account.",
      newPassword: "New Password",
      resetButton: "Reset Password",
      resettingPassword: "Resetting password...",
      resetSuccess:
        "Your password has been updated. Redirecting to Sign In...",
      missingTokenError:
        "A valid password reset token is required. Please use the reset link provided to you.",
      errors: {
        requiredField: "This field is required.",
        invalidEmail: "Please enter a valid email address.",
        weakPassword:
          "Password must be at least 8 characters and include uppercase, lowercase, and a number.",
        passwordMismatch: "Passwords do not match.",
        invalidPhone: "Please enter a valid phone number.",
        invalidCredentials: "Invalid email or password. Please try again.",
        duplicateEmail: "An account with this email already exists.",
        networkError:
          "Unable to reach the authentication server. Please check your connection and try again.",
        expiredSession: "Your session has expired. Please sign in again.",
        genericError: "Something went wrong. Please try again.",
      },
    },
    dashboard: {
      eyebrow: "Passenger Account",
      welcomePrefix: "Welcome back,",
      subtitle:
        "Manage your passenger profile and journey preferences from your RailBook BD dashboard.",
      profileTitle: "Profile Information",
      accountTitle: "Account Details",
      nameLabel: "Full Name",
      emailLabel: "Email Address",
      phoneLabel: "Phone Number",
      notProvided: "Not provided",
      languageLabel: "Preferred Language",
      verificationLabel: "Email Status",
      verified: "Verified",
      unverified: "Pending Verification",
      roleLabel: "Account Role",
      roleUser: "Passenger",
      roleAdmin: "Administrator",
      accountIdLabel: "Account ID",
      bookingSectionTitle: "Upcoming Journeys & Bookings",
      bookingSectionDesc:
        "Your ticket reservations and e-tickets will appear here once the booking module is connected in the next phase.",
      planTripButton: "Search Trains",
      loadingSession: "Verifying your session...",
    },
    searchPage: {
      loadingStations: "Loading stations...",
      noStationsFound: "No matching active stations found.",
      stationsLoadError:
        "Unable to load stations from the server. Please try again.",
      selectBothStationsError:
        "Please select both departure and destination stations.",
      pastDateError: "Journey date cannot be in the past.",
      invalidPassengerError: "Passengers must be between 1 and 4.",
      resultsTitle: "Train Search Results",
      modifySearch: "Modify Search",
      hideModifySearch: "Hide Search",
      filtersTitle: "Filter & Sort",
      trainTypeLabel: "Train Type",
      coachClassLabel: "Coach Class",
      allTypes: "All Types",
      allClasses: "All Classes",
      sortByLabel: "Sort By",
      earliestDeparture: "Earliest Departure",
      earliestArrival: "Earliest Arrival",
      shortestDuration: "Shortest Duration",
      loadingResults: "Searching available train schedules...",
      noTrainsFound: "No Matching Schedules Found",
      noTrainsFoundDesc:
        "No active trains match this route, operating day, or filter combination. Try another date or clear filters.",
      retryButton: "Retry",
      demoDataBadge: "Demo Data",
      demoNoticeBanner:
        "Schedules shown below are marked as demo reference data until verified against official Bangladesh Railway timetables.",
      verifiedSchedule: "Verified Schedule",
      unverifiedSchedule: "Unverified Schedule",
      overnightBadge: "Overnight",
      fareLabel: "Fare",
      fareUnavailable: "Fare information unavailable",
      seatAvailabilityNotice: "Seat availability will be confirmed during booking.",
      viewCoaches: "View Coaches & Seat Inventory",
      hideCoaches: "Hide Coaches",
      loadingCoaches: "Loading coach and seat inventory...",
      noCoachesFound: "No coach inventory configured for this train yet.",
      totalSeatsLabel: "Total Inventory Seats",
      staticInventoryNote:
        "Static coach & seat inventory only. Live seat availability and booking will be enabled in the next phase.",
      operatingDaysLabel: "Runs on",
      previousPage: "Previous",
      nextPage: "Next",
      pageLabel: "Page",
      backToHome: "Back to Home",
    },
    booking: {
      selectSeatsAndBook: "Select Seats & Book",
      pageTitle: "Seat Selection & Passenger Details",
      pageSubtitle:
        "Choose your coach and seats to place a temporary hold while preparing your booking.",
      selectCoach: "Select Coach",
      seatMapTitle: "Coach Seat Map",
      legendAvailable: "Available",
      legendSelected: "Selected",
      legendHeld: "Held",
      legendBooked: "Booked",
      selectedSeatsLabel: "Selected Seats",
      maxSeatsHint: "You can select up to 4 seats per booking.",
      passengerDetailsTitle: "Passenger Details",
      passengerForSeat: "Passenger for Seat",
      fullName: "Full Name",
      age: "Age",
      gender: "Gender",
      male: "Male",
      female: "Female",
      other: "Other",
      idType: "ID Type",
      nid: "National ID (NID)",
      birthCert: "Birth Certificate",
      passport: "Passport",
      idNumber: "ID Number",
      phoneOptional: "Phone (Optional)",
      confirmHoldButton: "Hold Seats & Prepare Booking",
      holdingSeats: "Reserving seats...",
      holdSuccessTitle: "Seats Held — Ready for Payment",
      bookingReference: "Booking Reference",
      holdExpiresIn: "Hold expires in",
      holdExpired: "Seat hold expired",
      paymentPhaseNotice:
        "Payment processing will be connected in the next phase. Your seats are currently held until the countdown expires.",
      cancelHold: "Cancel Hold",
      cancelling: "Cancelling...",
      bookingCancelled: "Booking hold cancelled and seats released.",
      noBookingsYet: "You have no bookings yet.",
      loadingBookings: "Loading your bookings...",
      statusLabel: "Status",
      seatsLabel: "Seats",
    },
    payment: {
      proceedToPayment: "Proceed to Payment (SSLCommerz)",
      initiatingPayment: "Connecting to SSLCommerz...",
      verifyingPayment: "Verifying payment status with server...",
      successTitle: "Payment Verified",
      successSubtitle:
        "Your payment has been validated server-side and your booking status is updated.",
      failedTitle: "Payment Failed",
      failedSubtitle:
        "Your payment could not be completed. Your booking was not confirmed.",
      cancelledTitle: "Payment Cancelled",
      cancelledSubtitle:
        "You cancelled the payment at the gateway. No charge was confirmed.",
      pendingTitle: "Payment Verification / Reconciliation",
      pendingSubtitle:
        "We are verifying your payment status with the server.",
      latePaymentNotice:
        "Your payment succeeded after the seat hold expired. The transaction has been recorded for manual refund/reconciliation.",
      transactionId: "Transaction ID",
      amountLabel: "Amount",
      methodLabel: "Method",
      dateLabel: "Date",
      historyTitle: "Payment History",
      historySubtitle: "Your SSLCommerz payment transactions.",
      noTransactions: "No payment transactions yet.",
      loadingTransactions: "Loading payment history...",
      refreshStatus: "Refresh Status",
    },
    admin: {
      portalTitle: "Admin Portal",
      forbiddenTitle: "403 — Admin Access Required",
      forbiddenDesc:
        "You do not have administrator permissions to view this area.",
      backToDashboard: "Return to User Dashboard",
      nav: {
        overview: "Overview",
        stations: "Stations",
        trains: "Trains",
        routes: "Routes",
        schedules: "Schedules",
        coaches: "Coaches",
        seats: "Seats",
        bookings: "Bookings",
        tickets: "Tickets",
        fares: "Fares",
        payments: "Payments",
        reconciliation: "Reconciliation",
        users: "Users",
        reports: "Reports",
        auditLogs: "Audit Logs",
      },
      common: {
        addNew: "Add New",
        edit: "Edit",
        save: "Save",
        cancel: "Cancel",
        delete: "Delete",
        active: "Active",
        inactive: "Inactive",
        activate: "Activate",
        deactivate: "Deactivate",
        searchPlaceholder: "Search...",
        loading: "Loading data...",
        noRecords: "No records found.",
        actions: "Actions",
        status: "Status",
        confirm: "Confirm",
      },
    },
    tickets: {
      myTicketsTitle: "My Digital Tickets",
      myTicketsSubtitle:
        "Confirmed tickets issued after verified payment. Download printable PDF or verify online.",
      noTickets: "No digital tickets issued yet.",
      loading: "Loading tickets...",
      errorLoad: "Unable to load tickets right now.",
      ticketRef: "Ticket Reference",
      bookingRef: "Booking Reference",
      issuedAt: "Issued At",
      passengers: "Passengers",
      seats: "Seats",
      viewDetails: "View Ticket",
      downloadPdf: "Download PDF",
      printTicket: "Print",
      verifyOnline: "Verify Online",
      closeModal: "Close",
      verifyTitle: "Digital Ticket Verification",
      verifyValid: "Valid Confirmed Ticket",
      verifyCancelled: "Ticket Cancelled",
      verifyRefunded: "Ticket Refunded",
      verifyInvalid: "Invalid or Unknown Ticket",
      verifyUnavailable: "Verification Unavailable",
      disclaimerLabel: "Verification Notice",
      adminTitle: "Digital Tickets",
      adminSubtitle: "Inspect issued, cancelled, and refunded digital tickets.",
    },
    ai: {
      title: "RailBook AI",
      statusOnline: "Online • EN / বাংলা",
      launcherLabel: "Open RailBook AI Assistant",
      closeLabel: "Close AI Assistant",
      welcomeMessage:
        "Assalamu Alaikum! I am RailBook AI. Ask me about searching trains, booking tickets, checking your booking status, or downloading PDF tickets.",
      suggestedQuestions: [
        "Find trains from Dhaka to Chattogram.",
        "How do I book a train ticket?",
        "How can I check my booking status?",
        "How do I download my ticket PDF?",
      ],
      inputPlaceholder: "Ask RailBook AI in English or বাংলা...",
      sendLabel: "Send message",
      loadingText: "RailBook AI is thinking...",
      errorText: "Could not reach RailBook AI. Please try again.",
      retryLabel: "Retry",
      clearLabel: "Clear chat",
      authRequiredHint: "Sign in to check personal bookings and tickets.",
    },
    fares: {
      title: "Official Fare Management",
      subtitle:
        "Manage draft, review, and verified official Bangladesh Railway fares with source provenance.",
      createDraft: "Create Draft Fare",
      editDraft: "Edit Draft",
      submitReview: "Submit for Review",
      approve: "Approve & Verify",
      reject: "Reject",
      expire: "Mark Expired",
      newVersion: "New Version",
      viewHistory: "History",
      sourceEvidence: "Source Evidence",
      noFares: "No fare records configured yet.",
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
    auth: {
      signIn: "লগইন",
      createAccount: "নতুন অ্যাকাউন্ট তৈরি করুন",
      fullName: "পূর্ণ নাম",
      fullNamePlaceholder: "আপনার পূর্ণ নাম লিখুন",
      emailAddress: "ইমেইল ঠিকানা",
      emailPlaceholder: "you@example.com",
      password: "পাসওয়ার্ড",
      passwordPlaceholder: "আপনার পাসওয়ার্ড লিখুন",
      confirmPassword: "পাসওয়ার্ড নিশ্চিত করুন",
      confirmPasswordPlaceholder: "পুনরায় পাসওয়ার্ড লিখুন",
      phoneLabel: "মোবাইল নম্বর (ঐচ্ছিক)",
      phonePlaceholder: "+880 1700-000000",
      preferredLanguage: "পছন্দের ভাষা",
      languageEnglish: "English",
      languageBangla: "বাংলা",
      rememberMe: "আমাকে লগইন অবস্থায় রাখুন",
      forgotPassword: "পাসওয়ার্ড ভুলে গেছেন?",
      signOut: "লগআউট",
      myDashboard: "আমার ড্যাশবোর্ড",
      loginTitle: "RailBook BD-তে লগইন করুন",
      loginSubtitle:
        "আপনার যাত্রী ড্যাশবোর্ডে প্রবেশ করুন এবং রেল ভ্রমণ পরিচালনা করুন।",
      noAccount: "এখনো অ্যাকাউন্ট নেই?",
      haveAccount: "ইতিমধ্যেই অ্যাকাউন্ট আছে?",
      registerTitle: "নতুন যাত্রী অ্যাকাউন্ট তৈরি করুন",
      registerSubtitle:
        "রুট পরিকল্পনা, পছন্দের ভাষা সংরক্ষণ ও ই-টিকিটিংয়ের জন্য নিবন্ধন করুন।",
      passwordHint:
        "কমপক্ষে ৮ অক্ষর, একটি বড় হাতের অক্ষর, একটি ছোট হাতের অক্ষর এবং একটি সংখ্যা থাকতে হবে।",
      showPassword: "পাসওয়ার্ড দেখুন",
      hidePassword: "পাসওয়ার্ড লুকান",
      signingIn: "লগইন হচ্ছে...",
      creatingAccount: "অ্যাকাউন্ট তৈরি হচ্ছে...",
      registerSuccessTitle: "অ্যাকাউন্ট সফলভাবে তৈরি হয়েছে",
      registerSuccessVerified:
        "আপনার যাত্রী অ্যাকাউন্ট প্রস্তুত এবং ইমেইল যাচাইকৃত।",
      registerSuccessUnverified:
        "আপনার যাত্রী অ্যাকাউন্ট তৈরি হয়েছে। ইমেইল যাচাইকরণ এখনো সম্পন্ন হয়নি (অযাচাইকৃত)।",
      goToDashboard: "আমার ড্যাশবোর্ডে যান",
      goToLogin: "লগইন পেজে যান",
      forgotTitle: "পাসওয়ার্ড ভুলে গেছেন?",
      forgotSubtitle:
        "পাসওয়ার্ড রিসেট অনুরোধ পাঠাতে আপনার নিবন্ধিত ইমেইল লিখুন।",
      sendResetLink: "পাসওয়ার্ড রিসেট অনুরোধ পাঠান",
      sendingRequest: "অনুরোধ পাঠানো হচ্ছে...",
      forgotResponseTitle: "অনুরোধ প্রক্রিয়াকরণ সম্পন্ন",
      forgotResponseNotice:
        "এই ইমেইলে অ্যাকাউন্ট থাকলে এবং সার্ভারে SMTP ইমেইল সেবা সক্রিয় থাকলে রিসেট নির্দেশনা পাঠানো হবে। ইমেইল সেবা কনফিগার করা না থাকলে অনুগ্রহ করে সাপোর্টে যোগাযোগ করুন।",
      backToLogin: "লগইন পেজে ফিরে যান",
      resetTitle: "নতুন পাসওয়ার্ড সেট করুন",
      resetSubtitle:
        "আপনার RailBook BD অ্যাকাউন্টের জন্য একটি শক্তিশালী নতুন পাসওয়ার্ড দিন।",
      newPassword: "নতুন পাসওয়ার্ড",
      resetButton: "পাসওয়ার্ড পরিবর্তন করুন",
      resettingPassword: "পাসওয়ার্ড পরিবর্তন হচ্ছে...",
      resetSuccess:
        "আপনার পাসওয়ার্ড সফলভাবে পরিবর্তিত হয়েছে। লগইন পেজে নেওয়া হচ্ছে...",
      missingTokenError:
        "বৈধ পাসওয়ার্ড রিসেট টোকেন পাওয়া যায়নি। অনুগ্রহ করে প্রদত্ত রিসেট লিংক ব্যবহার করুন।",
      errors: {
        requiredField: "এই ঘরটি পূরণ করা আবশ্যক।",
        invalidEmail: "অনুগ্রহ করে একটি সঠিক ইমেইল ঠিকানা লিখুন।",
        weakPassword:
          "পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে এবং বড় হাতের অক্ষর, ছোট হাতের অক্ষর ও সংখ্যা থাকতে হবে।",
        passwordMismatch: "পাসওয়ার্ড দুটি মিলছে না।",
        invalidPhone: "অনুগ্রহ করে একটি সঠিক ফোন নম্বর দিন।",
        invalidCredentials: "ইমেইল বা পাসওয়ার্ড সঠিক নয়। আবার চেষ্টা করুন।",
        duplicateEmail: "এই ইমেইল দিয়ে ইতিমধ্যেই একটি অ্যাকাউন্ট রয়েছে।",
        networkError:
          "অথেনটিকেশন সার্ভারের সাথে সংযোগ করা যাচ্ছে না। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।",
        expiredSession:
          "আপনার সেশনের মেয়াদ শেষ হয়েছে। অনুগ্রহ করে আবার লগইন করুন।",
        genericError: "কিছু একটা সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।",
      },
    },
    dashboard: {
      eyebrow: "যাত্রী অ্যাকাউন্ট",
      welcomePrefix: "স্বাগতম,",
      subtitle:
        "আপনার RailBook BD ড্যাশবোর্ড থেকে প্রোফাইল ও ভ্রমণের তথ্য পরিচালনা করুন।",
      profileTitle: "প্রোফাইল তথ্য",
      accountTitle: "অ্যাকাউন্টের বিবরণ",
      nameLabel: "পূর্ণ নাম",
      emailLabel: "ইমেইল ঠিকানা",
      phoneLabel: "মোবাইল নম্বর",
      notProvided: "দেওয়া হয়নি",
      languageLabel: "পছন্দের ভাষা",
      verificationLabel: "ইমেইল অবস্থা",
      verified: "যাচাইকৃত",
      unverified: "যাচাই অপেক্ষমাণ",
      roleLabel: "অ্যাকাউন্ট ধরন",
      roleUser: "যাত্রী",
      roleAdmin: "অ্যাডমিনিস্ট্রেটর",
      accountIdLabel: "অ্যাকাউন্ট আইডি",
      bookingSectionTitle: "আসন্ন যাত্রা ও বুকিং",
      bookingSectionDesc:
        "পরবর্তী ধাপে বুকিং সিস্টেম যুক্ত হলে আপনার টিকিট ও ই-টিকিট এখানে প্রদর্শিত হবে।",
      planTripButton: "ট্রেন খুঁজুন",
      loadingSession: "আপনার সেশন যাচাই করা হচ্ছে...",
    },
    searchPage: {
      loadingStations: "স্টেশন লোড হচ্ছে...",
      noStationsFound: "কোনো সক্রিয় স্টেশন পাওয়া যায়নি।",
      stationsLoadError:
        "সার্ভার থেকে স্টেশন তালিকা লোড করা যায়নি। আবার চেষ্টা করুন।",
      selectBothStationsError:
        "অনুগ্রহ করে যাত্রা শুরু ও গন্তব্য স্টেশন নির্বাচন করুন।",
      pastDateError: "যাত্রার তারিখ অতীতের হতে পারবে না।",
      invalidPassengerError: "যাত্রী সংখ্যা ১ থেকে ৪-এর মধ্যে হতে হবে।",
      resultsTitle: "ট্রেন অনুসন্ধানের ফলাফল",
      modifySearch: "অনুসন্ধান পরিবর্তন",
      hideModifySearch: "ফর্ম লুকান",
      filtersTitle: "ফিল্টার ও সাজানো",
      trainTypeLabel: "ট্রেনের ধরন",
      coachClassLabel: "কোচ শ্রেণি",
      allTypes: "সব ধরন",
      allClasses: "সব শ্রেণি",
      sortByLabel: "সাজানোর ক্রম",
      earliestDeparture: "আগে ছাড়ার সময়",
      earliestArrival: "আগে পৌঁছানোর সময়",
      shortestDuration: "সবচেয়ে কম সময়",
      loadingResults: "নির্ধারিত ট্রেনের সময়সূচী খোঁজা হচ্ছে...",
      noTrainsFound: "কোনো মিল থাকা সময়সূচী পাওয়া যায়নি",
      noTrainsFoundDesc:
        "নির্বাচিত রুট, যাত্রার দিন বা ফিল্টারের জন্য কোনো সক্রিয় ট্রেন পাওয়া যায়নি। অন্য তারিখ বা ফিল্টার পরিবর্তন করে চেষ্টা করুন।",
      retryButton: "আবার চেষ্টা করুন",
      demoDataBadge: "ডেমো ডেটা",
      demoNoticeBanner:
        "নিচে প্রদর্শিত সময়সূচীগুলো ডেমো রেফারেন্স ডেটা হিসেবে চিহ্নিত—অফিশিয়াল বাংলাদেশ রেলওয়ে সময়সূচীর সাথে যাচাই না হওয়া পর্যন্ত এগুলো চূড়ান্ত নয়।",
      verifiedSchedule: "যাচাইকৃত সময়সূচী",
      unverifiedSchedule: "অযাচাইকৃত সময়সূচী",
      overnightBadge: "রাতব্যাপী যাত্রা",
      fareLabel: "ভাড়া",
      fareUnavailable: "ভাড়ার তথ্য পাওয়া যায়নি",
      seatAvailabilityNotice: "বুকিংয়ের সময় আসনের প্রাপ্যতা নিশ্চিত করা হবে।",
      viewCoaches: "কোচ ও আসন তালিকা দেখুন",
      hideCoaches: "কোচ লুকান",
      loadingCoaches: "কোচ ও আসন তালিকা লোড হচ্ছে...",
      noCoachesFound: "এই ট্রেনের জন্য এখনো কোচ তালিকা যুক্ত করা হয়নি।",
      totalSeatsLabel: "মোট নিবন্ধিত আসন",
      staticInventoryNote:
        "এটি শুধুমাত্র কোচ ও আসনের স্ট্যাটিক তালিকা। লাইভ আসন প্রাপ্যতা ও বুকিং পরবর্তী ধাপে যুক্ত হবে।",
      operatingDaysLabel: "চলাচলের দিন",
      previousPage: "পূর্ববর্তী",
      nextPage: "পরবর্তী",
      pageLabel: "পৃষ্ঠা",
      backToHome: "হোমপেজে ফিরে যান",
    },
    booking: {
      selectSeatsAndBook: "আসন নির্বাচন ও বুকিং",
      pageTitle: "আসন নির্বাচন ও যাত্রীর তথ্য",
      pageSubtitle:
        "আপনার কোচ ও আসন নির্বাচন করে সাময়িকভাবে হোল্ড করুন এবং বুকিং প্রস্তুত করুন।",
      selectCoach: "কোচ নির্বাচন করুন",
      seatMapTitle: "কোচের আসন বিন্যাস",
      legendAvailable: "খালি",
      legendSelected: "নির্বাচিত",
      legendHeld: "হোল্ড করা",
      legendBooked: "বুকড",
      selectedSeatsLabel: "নির্বাচিত আসন",
      maxSeatsHint: "প্রতি বুকিংয়ে সর্বোচ্চ ৪টি আসন নির্বাচন করা যাবে।",
      passengerDetailsTitle: "যাত্রীদের তথ্য",
      passengerForSeat: "আসনের যাত্রী",
      fullName: "পূর্ণ নাম",
      age: "বয়স",
      gender: "লিঙ্গ",
      male: "পুরুষ",
      female: "নারী",
      other: "অন্যান্য",
      idType: "পরিচয়পত্রের ধরন",
      nid: "জাতীয় পরিচয়পত্র (NID)",
      birthCert: "জন্ম নিবন্ধন",
      passport: "পাসপোর্ট",
      idNumber: "পরিচয়পত্র নম্বর",
      phoneOptional: "মোবাইল নম্বর (ঐচ্ছিক)",
      confirmHoldButton: "আসন হোল্ড ও বুকিং প্রস্তুত করুন",
      holdingSeats: "আসন হোল্ড করা হচ্ছে...",
      holdSuccessTitle: "আসন হোল্ড সম্পন্ন — পেমেন্টের জন্য প্রস্তুত",
      bookingReference: "বুকিং রেফারেন্স",
      holdExpiresIn: "হোল্ডের সময় বাকি",
      holdExpired: "আসন হোল্ডের মেয়াদ শেষ",
      paymentPhaseNotice:
        "পরবর্তী ধাপে পেমেন্ট সিস্টেম যুক্ত হবে। কাউন্টডাউন শেষ হওয়ার আগ পর্যন্ত আপনার আসন হোল্ড অবস্থায় থাকবে।",
      cancelHold: "হোল্ড বাতিল করুন",
      cancelling: "বাতিল হচ্ছে...",
      bookingCancelled: "বুকিং হোল্ড বাতিল করা হয়েছে এবং আসন মুক্ত হয়েছে।",
      noBookingsYet: "আপনার এখনো কোনো বুকিং নেই।",
      loadingBookings: "আপনার বুকিং তালিকা লোড হচ্ছে...",
      statusLabel: "অবস্থা",
      seatsLabel: "আসন",
    },
    payment: {
      proceedToPayment: "পেমেন্ট করুন (SSLCommerz)",
      initiatingPayment: "SSLCommerz-এর সাথে সংযুক্ত হচ্ছে...",
      verifyingPayment: "সার্ভার থেকে পেমেন্ট অবস্থা যাচাই করা হচ্ছে...",
      successTitle: "পেমেন্ট যাচাই সম্পন্ন",
      successSubtitle:
        "সার্ভার-সাইডে আপনার পেমেন্ট যাচাই হয়েছে এবং বুকিং আপডেট করা হয়েছে।",
      failedTitle: "পেমেন্ট ব্যর্থ হয়েছে",
      failedSubtitle:
        "আপনার পেমেন্ট সম্পন্ন হয়নি। বুকিং নিশ্চিত করা হয়নি।",
      cancelledTitle: "পেমেন্ট বাতিল করা হয়েছে",
      cancelledSubtitle:
        "আপনি গেটওয়েতে পেমেন্ট বাতিল করেছেন। কোনো চার্জ নিশ্চিত হয়নি।",
      pendingTitle: "পেমেন্ট যাচাই ও সমন্বয়",
      pendingSubtitle:
        "সার্ভার থেকে আপনার পেমেন্ট অবস্থা যাচাই করা হচ্ছে।",
      latePaymentNotice:
        "আসন হোল্ডের মেয়াদ শেষ হওয়ার পর পেমেন্ট সম্পন্ন হয়েছে। ম্যানুয়াল রিফান্ড/সমন্বয়ের জন্য লেনদেনটি সংরক্ষিত হয়েছে।",
      transactionId: "ট্রানজেকশন আইডি",
      amountLabel: "পরিমাণ",
      methodLabel: "মাধ্যম",
      dateLabel: "তারিখ",
      historyTitle: "পেমেন্ট ইতিহাস",
      historySubtitle: "আপনার SSLCommerz পেমেন্ট লেনদেনসমূহ।",
      noTransactions: "এখনো কোনো পেমেন্ট লেনদেন নেই।",
      loadingTransactions: "পেমেন্ট ইতিহাস লোড হচ্ছে...",
      refreshStatus: "অবস্থা রিফ্রেশ করুন",
    },
    admin: {
      portalTitle: "অ্যাডমিন পোর্টাল",
      forbiddenTitle: "৪০৩ — অ্যাডমিন অনুমতি প্রয়োজন",
      forbiddenDesc: "এই পেজ দেখার জন্য আপনার অ্যাডমিনিস্ট্রেটর অনুমতি নেই।",
      backToDashboard: "ইউজার ড্যাশবোর্ডে ফিরুন",
      nav: {
        overview: "ওভারভিউ",
        stations: "স্টেশন",
        trains: "ট্রেন",
        routes: "রুট",
        schedules: "সময়সূচী",
        coaches: "কোচ",
        seats: "আসন",
        bookings: "বুকিং",
        tickets: "টিকিট",
        fares: "ভাড়া",
        payments: "পেমেন্ট",
        reconciliation: "সমন্বয়",
        users: "ব্যবহারকারী",
        reports: "রিপোর্ট",
        auditLogs: "অডিট লগ",
      },
      common: {
        addNew: "নতুন যোগ করুন",
        edit: "সম্পাদনা",
        save: "সংরক্ষণ",
        cancel: "বাতিল",
        delete: "মুছুন",
        active: "সক্রিয়",
        inactive: "নিষ্ক্রিয়",
        activate: "সক্রিয় করুন",
        deactivate: "নিষ্ক্রিয় করুন",
        searchPlaceholder: "অনুসন্ধান করুন...",
        loading: "তথ্য লোড হচ্ছে...",
        noRecords: "কোনো তথ্য পাওয়া যায়নি।",
        actions: "কার্যক্রম",
        status: "অবস্থা",
        confirm: "নিশ্চিত করুন",
      },
    },
    tickets: {
      myTicketsTitle: "আমার ডিজিটাল টিকিট",
      myTicketsSubtitle:
        "পেমেন্ট যাচাইয়ের পর ইস্যুকৃত নিশ্চিত টিকিট। প্রিন্টযোগ্য PDF ডাউনলোড বা অনলাইনে যাচাই করুন।",
      noTickets: "এখনো কোনো ডিজিটাল টিকিট ইস্যু করা হয়নি।",
      loading: "টিকিট লোড হচ্ছে...",
      errorLoad: "এই মুহূর্তে টিকিট লোড করা যাচ্ছে না।",
      ticketRef: "টিকিট রেফারেন্স",
      bookingRef: "বুকিং রেফারেন্স",
      issuedAt: "ইস্যুর সময়",
      passengers: "যাত্রীবৃন্দ",
      seats: "আসনসমূহ",
      viewDetails: "টিকিট দেখুন",
      downloadPdf: "PDF ডাউনলোড",
      printTicket: "প্রিন্ট",
      verifyOnline: "অনলাইনে যাচাই",
      closeModal: "বন্ধ করুন",
      verifyTitle: "ডিজিটাল টিকিট যাচাই",
      verifyValid: "বৈধ নিশ্চিত টিকিট",
      verifyCancelled: "টিকিট বাতিল করা হয়েছে",
      verifyRefunded: "টিকিট রিফান্ড সম্পন্ন",
      verifyInvalid: "অবৈধ বা অজানা টিকিট",
      verifyUnavailable: "যাচাইকরণ উপলব্ধ নয়",
      disclaimerLabel: "যাচাইকরণ বিজ্ঞপ্তি",
      adminTitle: "ডিজিটাল টিকিটসমূহ",
      adminSubtitle: "ইস্যু, বাতিল এবং রিফান্ডকৃত ডিজিটাল টিকিট পর্যবেক্ষণ করুন।",
    },
    ai: {
      title: "RailBook AI",
      statusOnline: "সক্রিয় • বাংলা / EN",
      launcherLabel: "RailBook AI সহকারী খুলুন",
      closeLabel: "সহকারী বন্ধ করুন",
      welcomeMessage:
        "আসসালামু আলাইকুম! আমি RailBook AI। ট্রেন খোঁজা, টিকিট বুকিং এবং আপনার বুকিং সংক্রান্ত তথ্য জানতে আমাকে প্রশ্ন করুন।",
      suggestedQuestions: [
        "ঢাকা থেকে চট্টগ্রামের ট্রেন খুঁজে দিন।",
        "কীভাবে ট্রেনের টিকিট বুক করব?",
        "আমার বুকিং স্ট্যাটাস কীভাবে দেখব?",
        "টিকিট PDF ডাউনলোড করব কীভাবে?",
      ],
      inputPlaceholder: "বাংলা বা ইংরেজিতে আপনার প্রশ্ন লিখুন...",
      sendLabel: "বার্তা পাঠান",
      loadingText: "RailBook AI উত্তর তৈরি করছে...",
      errorText: "RailBook AI-এর সাথে সংযোগ করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।",
      retryLabel: "আবার চেষ্টা করুন",
      clearLabel: "চ্যাট মুছুন",
      authRequiredHint: "ব্যক্তিগত বুকিং ও টিকিট দেখতে লগইন করুন।",
    },
    fares: {
      title: "অফিশিয়াল ভাড়া ব্যবস্থাপনা",
      subtitle:
        "উৎস প্রমাণসহ খসড়া, পর্যালোচনা ও যাচাইকৃত বাংলাদেশ রেলওয়ের ভাড়া পরিচালনা করুন।",
      createDraft: "খসড়া ভাড়া তৈরি করুন",
      editDraft: "খসড়া সম্পাদনা",
      submitReview: "পর্যালোচনায় পাঠান",
      approve: "অনুমোদন ও যাচাই",
      reject: "প্রত্যাখ্যান",
      expire: "মেয়াদোত্তীর্ণ করুন",
      newVersion: "নতুন সংস্করণ",
      viewHistory: "ইতিহাস",
      sourceEvidence: "উৎস প্রমাণ",
      noFares: "এখনো কোনো ভাড়ার রেকর্ড তৈরি করা হয়নি।",
    },
  },
};
