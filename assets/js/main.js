(function () {
  "use strict";

  const CONFIG = {
    convexUrl: "https://accurate-guineapig-936.convex.cloud",
    hotelPhone: "233509394218",
    hotelPhoneDisplay: "+233 (0) 302 984 829 / +233 (0) 303 400 645",
    hotelWhatsAppDisplay: "+233 (0) 509 394 218",
    hotelEmail: "reservations@swissghahomes.com",
    hotelLocation: "Accra, Ghana",
    facebookUrl: "https://web.facebook.com/swissgha.homes?ref=br_rs&_rdc=1&_rdr",
    paystackPublicKey: "pk_live_d2e87e9380acac7fb74ff84cb6b9e22785355081",
    adminAllowedEmails: [],
  };

  const STORAGE_KEYS = {
    rooms: "sgh_room_types",
    bookings: "sgh_bookings",
    blockedDates: "sgh_blocked_dates",
    emailLogs: "sgh_email_logs",
    adminSession: "sgh_admin_session",
  };

  const SAMPLE_ROOMS = [
    {
      id: "standard-room",
      _id: "standard-room",
      name: "Standard Room",
      description:
        "A calm, well-appointed room for short stays, business trips, and restful nights close to SwissGha hospitality.",
      pricePerNight: 450,
      totalRooms: 10,
      maxAdults: 2,
      maxChildren: 1,
      imageUrl:
        "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=80",
      gallery: [
        "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1560185893-a55cbc8c57e8?auto=format&fit=crop&w=1200&q=80",
      ],
      amenities: ["Wi-Fi", "Breakfast", "Air Conditioning"],
      isActive: true,
      createdAt: Date.now(),
    },
    {
      id: "deluxe-room",
      _id: "deluxe-room",
      name: "Deluxe Room",
      description:
        "A spacious room with extra comfort, warm finishes, and a practical work corner for guests who want more room to settle in.",
      pricePerNight: 650,
      totalRooms: 6,
      maxAdults: 2,
      maxChildren: 1,
      imageUrl:
        "https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1200&q=80",
      gallery: [
        "https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1618220179428-22790b461013?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=1200&q=80",
      ],
      amenities: ["Wi-Fi", "Breakfast", "Air Conditioning", "Workspace"],
      isActive: true,
      createdAt: Date.now(),
    },
    {
      id: "executive-suite",
      _id: "executive-suite",
      name: "Executive Suite",
      description:
        "A premium suite with a relaxed lounge feel, private balcony energy, and elevated details for retreats or executive stays.",
      pricePerNight: 1200,
      totalRooms: 3,
      maxAdults: 2,
      maxChildren: 2,
      imageUrl:
        "https://images.unsplash.com/photo-1591088398332-8a7791972843?auto=format&fit=crop&w=1200&q=80",
      gallery: [
        "https://images.unsplash.com/photo-1591088398332-8a7791972843?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1615873968403-89e068629265?auto=format&fit=crop&w=1200&q=80",
      ],
      amenities: ["Wi-Fi", "Breakfast", "Balcony", "Workspace", "Mini Lounge"],
      isActive: true,
      createdAt: Date.now(),
    },
    {
      id: "family-room",
      _id: "family-room",
      name: "Family Room",
      description:
        "A flexible room for families, with generous sleeping space and the simple comforts needed for an easy shared stay.",
      pricePerNight: 900,
      totalRooms: 4,
      maxAdults: 2,
      maxChildren: 3,
      imageUrl:
        "https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=1200&q=80",
      gallery: [
        "https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1560448075-bb485b067938?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1200&q=80",
      ],
      amenities: ["Wi-Fi", "Breakfast", "Family Space", "Air Conditioning"],
      isActive: true,
      createdAt: Date.now(),
    },
    {
      id: "conference-guest-room",
      _id: "conference-guest-room",
      name: "Conference Guest Room",
      description:
        "A polished room for retreat and conference guests who want fast access to sessions, meals, and quiet rest between programs.",
      pricePerNight: 700,
      totalRooms: 5,
      maxAdults: 2,
      maxChildren: 0,
      imageUrl:
        "https://images.unsplash.com/photo-1551776235-dde6d482980b?auto=format&fit=crop&w=1200&q=80",
      gallery: [
        "https://images.unsplash.com/photo-1551776235-dde6d482980b?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1200&q=80",
      ],
      amenities: ["Wi-Fi", "Breakfast", "Workspace", "Conference Access"],
      isActive: true,
      createdAt: Date.now(),
    },
  ];

  const state = {
    convexClient: null,
    revealObserver: null,
  };

  function getRoomId(room) {
    return room?._id || room?.id || room?.roomTypeId || "";
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function readStorage(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      return value ? JSON.parse(value) : fallback;
    } catch (error) {
      console.warn("Local storage could not be read.", error);
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.warn("Local storage could not be saved.", error);
    }
  }

  function ensureLocalSeedData() {
    if (!localStorage.getItem(STORAGE_KEYS.rooms)) {
      writeStorage(STORAGE_KEYS.rooms, SAMPLE_ROOMS);
    }

    if (!localStorage.getItem(STORAGE_KEYS.bookings)) {
      writeStorage(STORAGE_KEYS.bookings, []);
    }

    if (!localStorage.getItem(STORAGE_KEYS.blockedDates)) {
      writeStorage(STORAGE_KEYS.blockedDates, []);
    }

    if (!localStorage.getItem(STORAGE_KEYS.emailLogs)) {
      writeStorage(STORAGE_KEYS.emailLogs, []);
    }
  }

  function canUseConvex() {
    const hasUrl = CONFIG.convexUrl && CONFIG.convexUrl.startsWith("http");
    return Boolean(hasUrl && window.convex && window.convex.ConvexClient);
  }

  function getConvexClient() {
    if (!canUseConvex()) {
      return null;
    }

    if (!state.convexClient) {
      state.convexClient = new window.convex.ConvexClient(CONFIG.convexUrl);
    }

    return state.convexClient;
  }

  function setConvexAuth(fetchToken, onChange) {
    const client = getConvexClient();
    if (client && typeof client.setAuth === "function") {
      client.setAuth(fetchToken, onChange);
    }
  }

  function clearConvexAuth() {
    const client = getConvexClient();
    if (client && typeof client.clearAuth === "function") {
      client.clearAuth();
    }
  }

  async function convexQuery(name, args) {
    const client = getConvexClient();
    if (!client) {
      throw new Error("Convex is not configured.");
    }
    return client.query(name, args || {});
  }

  async function convexMutation(name, args) {
    const client = getConvexClient();
    if (!client) {
      throw new Error("Convex is not configured.");
    }
    return client.mutation(name, args || {});
  }

  async function convexAction(name, args) {
    const client = getConvexClient();
    if (!client || typeof client.action !== "function") {
      throw new Error("Convex actions are not available.");
    }
    return client.action(name, args || {});
  }

  async function backendCall(kind, name, args, fallback, options) {
    const settings = {
      fallbackOnError: true,
      ...(options || {}),
    };

    if (canUseConvex()) {
      try {
        if (kind === "query") return await convexQuery(name, args);
        if (kind === "action") return await convexAction(name, args);
        return await convexMutation(name, args);
      } catch (error) {
        if (!settings.fallbackOnError) {
          throw error;
        }
        console.warn(`Convex ${kind} failed. Using local MVP data.`, error);
      }
    }

    return fallback();
  }

  function adminBackendCall(kind, name, args, fallback) {
    return backendCall(kind, name, args, fallback, { fallbackOnError: false });
  }

  function todayString() {
    return new Date().toISOString().slice(0, 10);
  }

  function addDays(dateString, days) {
    const date = dateString ? new Date(`${dateString}T00:00:00`) : new Date();
    date.setDate(date.getDate() + days);
    return date.toISOString().slice(0, 10);
  }

  function calculateNights(checkIn, checkOut) {
    if (!checkIn || !checkOut) {
      return 0;
    }

    const start = Date.parse(`${checkIn}T00:00:00Z`);
    const end = Date.parse(`${checkOut}T00:00:00Z`);

    if (Number.isNaN(start) || Number.isNaN(end)) {
      return 0;
    }

    return Math.max(0, Math.round((end - start) / 86400000));
  }

  function checkInReminderTimestamp(checkIn) {
    const checkInMorning = Date.parse(`${checkIn}T08:00:00Z`);
    const minimumDelay = Date.now() + 5 * 60 * 1000;

    if (Number.isNaN(checkInMorning)) {
      return minimumDelay;
    }

    return Math.max(checkInMorning, minimumDelay);
  }

  function validateStay({ checkIn, checkOut, adults, rooms }, allowPastDates) {
    const guestAdults = Number(adults || 0);
    const requestedRooms = Number(rooms || 0);
    const nights = calculateNights(checkIn, checkOut);

    if (!checkIn || !checkOut) {
      return { ok: false, message: "Please choose both check-in and check-out dates.", nights };
    }

    if (!allowPastDates && checkIn < todayString()) {
      return { ok: false, message: "Check-in date cannot be in the past.", nights };
    }

    if (nights < 1) {
      return { ok: false, message: "Check-out must be after check-in.", nights };
    }

    if (guestAdults < 1) {
      return { ok: false, message: "At least one adult is required.", nights };
    }

    if (requestedRooms < 1) {
      return { ok: false, message: "At least one room is required.", nights };
    }

    return { ok: true, message: "", nights };
  }

  function overlaps(existingCheckIn, existingCheckOut, requestedCheckIn, requestedCheckOut) {
    return existingCheckIn < requestedCheckOut && existingCheckOut > requestedCheckIn;
  }

  function formatMoney(amount) {
    return new Intl.NumberFormat("en-GH", {
      style: "currency",
      currency: "GHS",
      maximumFractionDigits: 0,
    }).format(Number(amount || 0));
  }

  function formatDateTime(timestamp) {
    if (!timestamp) return "Not scheduled";

    return new Intl.DateTimeFormat("en-GH", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(timestamp));
  }

  function calculateAmounts(room, checkIn, checkOut, numberOfRooms) {
    const nights = calculateNights(checkIn, checkOut);
    const roomCount = Number(numberOfRooms || 1);
    const totalAmount = Number(room?.pricePerNight || 0) * nights * roomCount;
    const depositAmount = Math.round(totalAmount * 0.3);
    const balanceAmount = totalAmount - depositAmount;

    return {
      numberOfNights: nights,
      totalAmount,
      depositAmount,
      balanceAmount,
    };
  }

  function generateBookingCode(bookings) {
    const year = new Date().getFullYear();
    const existingCodes = new Set(bookings.map((booking) => booking.bookingCode));
    let sequence = bookings.filter((booking) => booking.bookingCode?.startsWith(`SGH-${year}`)).length + 1;
    let bookingCode = `SGH-${year}-${String(sequence).padStart(4, "0")}`;

    while (existingCodes.has(bookingCode)) {
      sequence += 1;
      bookingCode = `SGH-${year}-${String(sequence).padStart(4, "0")}`;
    }

    return bookingCode;
  }

  function getQueryParams() {
    return Object.fromEntries(new URLSearchParams(window.location.search).entries());
  }

  function getAssetPath(fileName) {
    const isAdminPage = window.location.pathname.includes("/admin/");
    return `${isAdminPage ? "../" : ""}${fileName}`;
  }

  function buildQuery(params) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        query.set(key, value);
      }
    });
    return query.toString();
  }

  function generateWhatsAppLink(message) {
    return `https://wa.me/${CONFIG.hotelPhone}?text=${encodeURIComponent(message)}`;
  }

  function setText(selector, value) {
    const element = document.querySelector(selector);
    if (element) {
      element.textContent = value;
    }
  }

  function setHtml(selector, value) {
    const element = document.querySelector(selector);
    if (element) {
      element.innerHTML = value;
    }
  }

  function refreshIcons() {
    if (window.lucide) {
      window.lucide.createIcons({
        attrs: {
          "stroke-width": 1.8,
        },
      });
    }
    prepareRevealTransitions();
  }

  function getRevealObserver() {
    if (state.revealObserver) {
      return state.revealObserver;
    }

    if (!("IntersectionObserver" in window)) {
      return null;
    }

    state.revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          state.revealObserver.unobserve(entry.target);
        });
      },
      {
        threshold: 0.14,
        rootMargin: "0px 0px -8% 0px",
      }
    );

    return state.revealObserver;
  }

  function prepareRevealTransitions(root) {
    const motionReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const observer = getRevealObserver();
    const scope = root || document;
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
    const revealSelectors = [
      ".room-card",
      ".feature-card",
      ".summary-card",
      ".contact-box",
      ".image-band",
      ".gallery-grid img",
      ".details-gallery-main",
      ".details-thumb-grid img",
      ".stat-card",
      ".admin-card",
      ".admin-sidebar a",
      ".booking-panel",
      ".summary-row",
      ".alert",
      ".table tbody tr",
      ".empty-state",
    ].join(",");

    scope.querySelectorAll(revealSelectors).forEach((element) => {
      if (element.classList.contains("reveal-in")) {
        return;
      }

      element.classList.add("reveal-in");

      const rect = element.getBoundingClientRect();
      const isAlreadyInView = rect.top < viewportHeight * 0.92 && rect.bottom > -80;

      if (motionReduced || !observer || isAlreadyInView) {
        element.classList.add("is-visible");
        return;
      }

      observer.observe(element);
      window.setTimeout(() => {
        element.classList.add("is-visible");
      }, 1200);
    });
  }

  function amenityIcon(amenity) {
    const lower = amenity.toLowerCase();

    if (lower.includes("wi-fi") || lower.includes("wifi")) return "wifi";
    if (lower.includes("breakfast") || lower.includes("coffee")) return "coffee";
    if (lower.includes("conditioning") || lower.includes("air")) return "wind";
    if (lower.includes("workspace") || lower.includes("conference")) return "briefcase-business";
    if (lower.includes("family") || lower.includes("guest")) return "users";
    if (lower.includes("balcony")) return "sun";
    if (lower.includes("lounge")) return "sofa";
    return "check-circle";
  }

  function renderAmenities(amenities, compact) {
    return (amenities || [])
      .map(
        (amenity) => `
          <span class="${compact ? "amenity-chip amenity-chip-sm" : "amenity-chip"}">
            <i data-lucide="${amenityIcon(amenity)}"></i>
            ${escapeHtml(amenity)}
          </span>
        `
      )
      .join("");
  }

  function availabilityStatus(availableCount, requestedRooms) {
    if (availableCount <= 0) return "Fully booked";
    if (availableCount < Number(requestedRooms || 1) || availableCount <= 2) return "Few rooms left";
    return "Available";
  }

  function statusBadge(status) {
    const normalized = String(status || "").toLowerCase();
    const classes = {
      pending: "text-bg-warning",
      confirmed: "text-bg-success",
      cancelled: "text-bg-danger",
      completed: "text-bg-secondary",
      unpaid: "text-bg-light border",
      deposit_paid: "text-bg-success",
      fully_paid: "text-bg-primary",
      not_sent: "text-bg-light border",
      scheduled: "text-bg-info",
      sent: "text-bg-success",
      skipped: "text-bg-warning",
      failed: "text-bg-danger",
      local_only: "text-bg-secondary",
      available: "text-bg-success",
      "few rooms left": "text-bg-warning",
      "fully booked": "text-bg-danger",
    };

    return `<span class="badge ${classes[normalized] || "text-bg-secondary"}">${escapeHtml(status)}</span>`;
  }

  function roomCard(room, options) {
    const settings = {
      showAvailability: false,
      query: {},
      ...options,
    };
    const roomId = getRoomId(room);
    const detailUrl = `room-details.html?${buildQuery({ roomTypeId: roomId, ...settings.query })}`;
    const bookingUrl = `booking.html?${buildQuery({ roomTypeId: roomId, ...settings.query })}`;
    const whatsAppMessage = `Hello SwissGha Homes, I would like to ask about the ${room.name}.`;
    const availableCount = Number(room.availableCount ?? room.totalRooms ?? 0);
    const guestLine = `${room.maxAdults} adult${room.maxAdults === 1 ? "" : "s"}${
      room.maxChildren ? `, ${room.maxChildren} child${room.maxChildren === 1 ? "" : "ren"}` : ""
    }`;
    const availability = settings.showAvailability
      ? `
        <div class="d-flex align-items-center justify-content-between gap-2 mt-3">
          ${statusBadge(room.availabilityStatus || availabilityStatus(availableCount, settings.query.rooms))}
          <span class="small text-muted">${availableCount} ${escapeHtml(room.name)}${availableCount === 1 ? "" : "s"} available</span>
        </div>
      `
      : "";
    const priceBlock =
      settings.showAvailability && room.totalAmount
        ? `
          <div class="price-summary">
            <span>${formatMoney(room.pricePerNight)} / night</span>
            <small>${formatMoney(room.totalAmount)} total</small>
            <small>${formatMoney(room.depositAmount)} deposit required</small>
          </div>
        `
        : `<p class="room-price mb-0">${formatMoney(room.pricePerNight)} <span>/ night</span></p>`;

    return `
      <article class="room-card h-100">
        <img src="${escapeHtml(room.imageUrl)}" alt="${escapeHtml(room.name)}" loading="lazy">
        <div class="room-card-body">
          <div class="d-flex align-items-start justify-content-between gap-3">
            <div>
              <h3>${escapeHtml(room.name)}</h3>
              <p class="room-meta"><i data-lucide="users"></i>${escapeHtml(guestLine)}</p>
            </div>
            ${priceBlock}
          </div>
          <p class="room-description">${escapeHtml(room.description)}</p>
          <div class="amenity-list">${renderAmenities(room.amenities, true)}</div>
          ${availability}
          <div class="room-actions">
            <a class="btn btn-outline-primary" href="${detailUrl}">View Details</a>
            <a class="btn btn-primary" href="${bookingUrl}">Book Now</a>
            <a class="btn btn-icon" href="${generateWhatsAppLink(whatsAppMessage)}" target="_blank" rel="noopener" aria-label="Ask on WhatsApp" title="Ask on WhatsApp">
              <i data-lucide="message-circle"></i>
            </a>
          </div>
        </div>
      </article>
    `;
  }

  function getLocalRooms() {
    ensureLocalSeedData();
    return readStorage(STORAGE_KEYS.rooms, SAMPLE_ROOMS);
  }

  function saveLocalRooms(rooms) {
    writeStorage(STORAGE_KEYS.rooms, rooms);
  }

  function getLocalBookings() {
    ensureLocalSeedData();
    return readStorage(STORAGE_KEYS.bookings, []);
  }

  function saveLocalBookings(bookings) {
    writeStorage(STORAGE_KEYS.bookings, bookings);
  }

  function getLocalBlockedDates() {
    ensureLocalSeedData();
    return readStorage(STORAGE_KEYS.blockedDates, []);
  }

  function getLocalEmailLogs() {
    ensureLocalSeedData();
    return readStorage(STORAGE_KEYS.emailLogs, []);
  }

  function saveLocalBlockedDates(blockedDates) {
    writeStorage(STORAGE_KEYS.blockedDates, blockedDates);
  }

  function saveLocalEmailLogs(emailLogs) {
    writeStorage(STORAGE_KEYS.emailLogs, emailLogs);
  }

  function logLocalEmail({ booking, emailType, subject, status, scheduledFor }) {
    const emailLogs = getLocalEmailLogs();
    emailLogs.push({
      id: `email-${Date.now()}-${emailLogs.length + 1}`,
      _id: `email-${Date.now()}-${emailLogs.length + 1}`,
      bookingCode: booking.bookingCode,
      guestEmail: booking.guestEmail,
      emailType,
      subject,
      provider: "localStorage",
      status,
      scheduledFor,
      sentAt: status === "local_only" ? Date.now() : undefined,
      createdAt: Date.now(),
    });
    saveLocalEmailLogs(emailLogs);
  }

  function localAvailableRooms(args) {
    const checkIn = args.checkIn;
    const checkOut = args.checkOut;
    const adults = Number(args.adults || 1);
    const children = Number(args.children || 0);
    const numberOfRooms = Number(args.numberOfRooms || args.rooms || 1);
    const rooms = getLocalRooms().filter(
      (room) => room.isActive && room.maxAdults >= adults && room.maxChildren >= children
    );
    const bookings = getLocalBookings();
    const blockedDates = getLocalBlockedDates();

    return rooms
      .map((room) => {
        const roomId = getRoomId(room);
        const overlappingConfirmedBookings = bookings
          .filter(
            (booking) =>
              booking.roomTypeId === roomId &&
              booking.bookingStatus === "confirmed" &&
              overlaps(booking.checkIn, booking.checkOut, checkIn, checkOut)
          )
          .reduce((total, booking) => total + Number(booking.numberOfRooms || 1), 0);

        const overlappingBlockedRooms = blockedDates.filter(
          (blockedDate) =>
            blockedDate.roomTypeId === roomId &&
            overlaps(blockedDate.startDate, blockedDate.endDate, checkIn, checkOut)
        ).length;

        const availableCount = Math.max(
          0,
          Number(room.totalRooms) - overlappingConfirmedBookings - overlappingBlockedRooms
        );
        const amounts = calculateAmounts(room, checkIn, checkOut, numberOfRooms);

        return {
          ...room,
          availableCount,
          availabilityStatus: availabilityStatus(availableCount, numberOfRooms),
          ...amounts,
        };
      })
      .filter((room) => room.availableCount >= numberOfRooms);
  }

  const api = {
    getActiveRooms() {
      return backendCall("query", "rooms:getActiveRooms", {}, () =>
        getLocalRooms().filter((room) => room.isActive)
      );
    },

    getRoomById(roomTypeId) {
      return backendCall("query", "rooms:getRoomById", { roomTypeId }, () =>
        getLocalRooms().find((room) => getRoomId(room) === roomTypeId)
      );
    },

    createRoomType(input) {
      return adminBackendCall("mutation", "rooms:createRoomType", input, () => {
        const rooms = getLocalRooms();
        const id = `room-${Date.now()}`;
        const room = {
          id,
          _id: id,
          ...input,
          pricePerNight: Number(input.pricePerNight),
          totalRooms: Number(input.totalRooms),
          maxAdults: Number(input.maxAdults),
          maxChildren: Number(input.maxChildren),
          isActive: true,
          createdAt: Date.now(),
        };
        rooms.push(room);
        saveLocalRooms(rooms);
        return room;
      });
    },

    updateRoomType(input) {
      return adminBackendCall("mutation", "rooms:updateRoomType", input, () => {
        const rooms = getLocalRooms();
        const index = rooms.findIndex((room) => getRoomId(room) === input.roomTypeId);
        if (index === -1) return null;

        rooms[index] = {
          ...rooms[index],
          ...input,
          pricePerNight: Number(input.pricePerNight),
          totalRooms: Number(input.totalRooms),
          maxAdults: Number(input.maxAdults),
          maxChildren: Number(input.maxChildren),
        };
        delete rooms[index].roomTypeId;
        saveLocalRooms(rooms);
        return rooms[index];
      });
    },

    disableRoomType(roomTypeId) {
      return adminBackendCall("mutation", "rooms:disableRoomType", { roomTypeId }, () => {
        const rooms = getLocalRooms().map((room) =>
          getRoomId(room) === roomTypeId ? { ...room, isActive: false } : room
        );
        saveLocalRooms(rooms);
        return { ok: true };
      });
    },

    getAvailableRooms(args) {
      const payload = {
        checkIn: args.checkIn,
        checkOut: args.checkOut,
        adults: Number(args.adults || 1),
        children: Number(args.children || 0),
        numberOfRooms: Number(args.numberOfRooms || args.rooms || 1),
      };
      return backendCall("query", "bookings:getAvailableRooms", payload, () =>
        localAvailableRooms(payload)
      );
    },

    createBooking(input) {
      return backendCall("mutation", "bookings:createBooking", input, async () => {
        const bookings = getLocalBookings();
        const room = await api.getRoomById(input.roomTypeId);
        const amounts = calculateAmounts(room, input.checkIn, input.checkOut, input.numberOfRooms);
        const booking = {
          id: `booking-${Date.now()}`,
          _id: `booking-${Date.now()}`,
          bookingCode: generateBookingCode(bookings),
          guestName: input.guestName,
          guestPhone: input.guestPhone,
          guestEmail: input.guestEmail,
          country: input.country,
          roomTypeId: input.roomTypeId,
          roomName: room?.name || "Room",
          checkIn: input.checkIn,
          checkOut: input.checkOut,
          adults: Number(input.adults),
          children: Number(input.children || 0),
          numberOfRooms: Number(input.numberOfRooms || 1),
          totalAmount: amounts.totalAmount,
          depositAmount: amounts.depositAmount,
          balanceAmount: amounts.balanceAmount,
          bookingStatus: "pending",
          paymentStatus: "unpaid",
          bookingEmailStatus: "local_only",
          depositEmailStatus: "not_sent",
          reminderEmailStatus: "scheduled",
          reminderScheduledFor: checkInReminderTimestamp(input.checkIn),
          specialRequest: input.specialRequest || "",
          createdAt: Date.now(),
        };

        bookings.push(booking);
        saveLocalBookings(bookings);
        logLocalEmail({
          booking,
          emailType: "booking_received",
          subject: `SwissGha Homes booking received - ${booking.bookingCode}`,
          status: "local_only",
        });
        logLocalEmail({
          booking,
          emailType: "check_in_reminder",
          subject: `Your SwissGha Homes stay starts today - ${booking.bookingCode}`,
          status: "scheduled",
          scheduledFor: booking.reminderScheduledFor,
        });
        return booking;
      });
    },

    getBookingByCode(bookingCode) {
      return backendCall("query", "bookings:getBookingByCode", { bookingCode }, () =>
        getLocalBookings().find((booking) => booking.bookingCode === bookingCode)
      );
    },

    getAllBookings() {
      return adminBackendCall("query", "bookings:getAllBookings", {}, () => getLocalBookings());
    },

    getEmailLogsByBookingCode(bookingCode) {
      return adminBackendCall("query", "emails:getEmailLogsByBookingCode", { bookingCode }, () =>
        getLocalEmailLogs().filter((emailLog) => emailLog.bookingCode === bookingCode)
      );
    },

    updateBookingStatus(input) {
      return adminBackendCall("mutation", "bookings:updateBookingStatus", input, () => {
        const bookings = getLocalBookings().map((booking) =>
          booking.bookingCode === input.bookingCode
            ? { ...booking, bookingStatus: input.bookingStatus }
            : booking
        );
        saveLocalBookings(bookings);
        return { ok: true };
      });
    },

    updatePaymentStatus(input) {
      return adminBackendCall("mutation", "bookings:updatePaymentStatus", input, () => {
        const bookings = getLocalBookings().map((booking) => {
          if (booking.bookingCode !== input.bookingCode) {
            return booking;
          }

          const paymentStatus = input.paymentStatus;
          const updatedBooking = {
            ...booking,
            paymentStatus,
            depositEmailStatus:
              paymentStatus === "deposit_paid" || paymentStatus === "fully_paid"
                ? "local_only"
                : booking.depositEmailStatus,
            balanceAmount: paymentStatus === "fully_paid" ? 0 : booking.balanceAmount,
          };

          if (paymentStatus === "deposit_paid" || paymentStatus === "fully_paid") {
            logLocalEmail({
              booking: updatedBooking,
              emailType: "deposit_confirmed",
              subject: `SwissGha Homes booking confirmed - ${booking.bookingCode}`,
              status: "local_only",
            });
          }

          return updatedBooking;
        });
        saveLocalBookings(bookings);
        return { ok: true };
      });
    },

    verifyPaystackPayment(input) {
      return backendCall("action", "payments:verifyPaystackPayment", input, async () => {
        await api.updateBookingStatus({
          bookingCode: input.bookingCode,
          bookingStatus: "confirmed",
        });
        await api.updatePaymentStatus({
          bookingCode: input.bookingCode,
          paymentStatus: "deposit_paid",
        });
        return {
          ok: true,
          status: "local_verified",
        };
      });
    },

    getPaystackReadiness() {
      return backendCall("action", "payments:getPaystackReadiness", {}, () => ({
        ready: !CONFIG.paystackPublicKey,
      }));
    },

    createBlockedDate(input) {
      return adminBackendCall("mutation", "blockedDates:createBlockedDate", input, () => {
        const blockedDates = getLocalBlockedDates();
        const blockedDate = {
          id: `blocked-${Date.now()}`,
          _id: `blocked-${Date.now()}`,
          ...input,
          createdAt: Date.now(),
        };
        blockedDates.push(blockedDate);
        saveLocalBlockedDates(blockedDates);
        return blockedDate;
      });
    },

    getBlockedDates() {
      return adminBackendCall("query", "blockedDates:getBlockedDates", {}, () => getLocalBlockedDates());
    },

    removeBlockedDate(blockedDateId) {
      return adminBackendCall("mutation", "blockedDates:removeBlockedDate", { blockedDateId }, () => {
        const blockedDates = getLocalBlockedDates().filter(
          (blockedDate) => getRoomId(blockedDate) !== blockedDateId && blockedDate._id !== blockedDateId
        );
        saveLocalBlockedDates(blockedDates);
        return { ok: true };
      });
    },

    getDashboardStats() {
      return adminBackendCall("query", "dashboard:getDashboardStats", {}, () => {
        const bookings = getLocalBookings();
        const rooms = getLocalRooms().filter((room) => room.isActive);
        const today = todayString();
        const blockedDates = getLocalBlockedDates();
        const confirmedBookings = bookings.filter((booking) => booking.bookingStatus === "confirmed");
        const pendingBookings = bookings.filter((booking) => booking.bookingStatus === "pending");
        const revenueExpected = bookings
          .filter((booking) => booking.bookingStatus !== "cancelled")
          .reduce((total, booking) => total + Number(booking.totalAmount || 0), 0);
        const depositsPaid = bookings
          .filter((booking) => booking.paymentStatus === "deposit_paid" || booking.paymentStatus === "fully_paid")
          .reduce((total, booking) => total + Number(booking.depositAmount || 0), 0);
        const bookedToday = confirmedBookings.filter((booking) =>
          overlaps(booking.checkIn, booking.checkOut, today, addDays(today, 1))
        ).length;
        const blockedToday = blockedDates.filter((blockedDate) =>
          overlaps(blockedDate.startDate, blockedDate.endDate, today, addDays(today, 1))
        ).length;
        const totalRoomCount = rooms.reduce((total, room) => total + Number(room.totalRooms || 0), 0);

        return {
          totalBookings: bookings.length,
          confirmedBookings: confirmedBookings.length,
          pendingBookings: pendingBookings.length,
          revenueExpected,
          depositsPaid,
          roomsAvailableToday: Math.max(0, totalRoomCount - bookedToday - blockedToday),
          recentBookings: bookings.slice(-5).reverse(),
        };
      });
    },

    setConvexAuth,
    clearConvexAuth,
  };

  function initSearchForms() {
    document.querySelectorAll(".booking-search-form").forEach((form) => {
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(form).entries());
        const validation = validateStay(data);

        if (!validation.ok) {
          alert(validation.message);
          return;
        }

        window.location.href = `availability.html?${buildQuery(data)}`;
      });
    });
  }

  function initDateDefaults() {
    const today = todayString();
    const tomorrow = addDays(today, 1);

    document.querySelectorAll('input[type="date"][name="checkIn"]').forEach((input) => {
      input.min = today;
      if (!input.value && input.dataset.defaultToday === "true") input.value = today;
    });

    document.querySelectorAll('input[type="date"][name="checkOut"]').forEach((input) => {
      input.min = tomorrow;
      if (!input.value && input.dataset.defaultTomorrow === "true") input.value = tomorrow;
    });
  }

  function initContactDetails() {
    document.querySelectorAll("[data-brand-logo]").forEach((image) => {
      image.setAttribute("src", getAssetPath("logo.png"));
    });
    document.querySelectorAll("[data-hotel-phone]").forEach((element) => {
      element.textContent = CONFIG.hotelPhoneDisplay;
    });
    document.querySelectorAll("[data-hotel-whatsapp]").forEach((element) => {
      element.textContent = CONFIG.hotelWhatsAppDisplay;
    });
    document.querySelectorAll("[data-hotel-email]").forEach((element) => {
      element.textContent = CONFIG.hotelEmail;
    });
    document.querySelectorAll("[data-hotel-location]").forEach((element) => {
      element.textContent = CONFIG.hotelLocation;
    });
    document.querySelectorAll("[data-footer-year]").forEach((element) => {
      element.textContent = new Date().getFullYear();
    });
    document.querySelectorAll("[data-whatsapp-default]").forEach((element) => {
      const message = element.getAttribute("data-whatsapp-default") || "Hello SwissGha Homes, I would like to make an inquiry.";
      element.setAttribute("href", generateWhatsAppLink(message));
    });
    document.querySelectorAll("[data-facebook-link]").forEach((element) => {
      element.setAttribute("href", CONFIG.facebookUrl);
    });
  }

  function initContactForm() {
    const form = document.querySelector("#contactForm");
    if (!form) return;

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      form.reset();
      alert("Thank you. SwissGha Homes will contact you shortly.");
    });
  }

  function initActiveNavigation() {
    const currentPage = window.location.pathname.split("/").pop() || "index.html";
    document.querySelectorAll(".navbar-nav .nav-link").forEach((link) => {
      const href = link.getAttribute("href") || "";
      const [linkPage = "", linkHash = ""] = href.split("#");
      const normalizedLinkPage = linkPage || "index.html";
      const currentHash = window.location.hash.replace("#", "");
      const isSamePage = normalizedLinkPage === currentPage;
      const isHashMatch = isSamePage && Boolean(linkHash) && currentHash === linkHash;
      const isPageOnlyMatch = !linkHash && isSamePage && !currentHash;

      if (isHashMatch || isPageOnlyMatch) {
        link.classList.add("active");
      } else {
        link.classList.remove("active");
      }
    });
  }

  function initScrollState() {
    const updateScrollState = () => {
      document.body.classList.toggle("is-scrolled", window.scrollY > 12);
    };

    updateScrollState();
    window.addEventListener("scroll", updateScrollState, { passive: true });
  }

  document.addEventListener("DOMContentLoaded", () => {
    ensureLocalSeedData();
    initDateDefaults();
    initSearchForms();
    initContactDetails();
    initContactForm();
    initActiveNavigation();
    window.addEventListener("hashchange", initActiveNavigation);
    initScrollState();
    refreshIcons();
  });

  window.SwissGha = {
    config: CONFIG,
    storageKeys: STORAGE_KEYS,
    sampleRooms: SAMPLE_ROOMS,
    api,
    utils: {
      addDays,
      buildQuery,
      calculateAmounts,
      calculateNights,
      checkInReminderTimestamp,
      escapeHtml,
      formatDateTime,
      formatMoney,
      generateWhatsAppLink,
      getAssetPath,
      getQueryParams,
      getRoomId,
      prepareRevealTransitions,
      refreshIcons,
      renderAmenities,
      roomCard,
      setHtml,
      setText,
      statusBadge,
      todayString,
      validateStay,
    },
  };
})();
