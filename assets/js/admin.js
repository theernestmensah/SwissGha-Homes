(function () {
  "use strict";

  const { api, config, utils } = window.SwissGha;

  function isLoginPage() {
    return window.location.pathname.endsWith("/login.html");
  }

  function adminUrl(path) {
    return new URL(path, window.location.href).href;
  }

  function getRedirectDestination() {
    const params = new URLSearchParams(window.location.search);
    const redirectUrl = params.get("redirect_url");

    if (!redirectUrl) {
      return adminUrl("dashboard.html");
    }

    try {
      const url = new URL(redirectUrl, window.location.href);
      if (url.origin === window.location.origin && url.pathname.includes("/admin/")) {
        return url.href;
      }
    } catch (error) {
      console.warn("Invalid admin redirect URL.", error);
    }

    return adminUrl("dashboard.html");
  }

  function showAdminAuthMessage(title, message) {
    document.body.classList.remove("admin-auth-pending");
    document.body.classList.add("admin-auth-ready");

    const target =
      document.querySelector("#adminAuthStatus") ||
      document.querySelector("#adminSignIn") ||
      document.querySelector(".admin-content") ||
      document.querySelector("main") ||
      document.body;
    if (!target) return;

    target.innerHTML = `
      <div class="empty-state">
        <h2 class="h5 fw-bold">${utils.escapeHtml(title)}</h2>
        <p class="mb-0">${utils.escapeHtml(message)}</p>
      </div>
    `;
  }

  function waitForClerk() {
    if (window.Clerk) {
      return Promise.resolve(window.Clerk);
    }

    return new Promise((resolve, reject) => {
      const startedAt = Date.now();
      const timer = window.setInterval(() => {
        if (window.Clerk) {
          window.clearInterval(timer);
          resolve(window.Clerk);
          return;
        }

        if (Date.now() - startedAt > 10000) {
          window.clearInterval(timer);
          reject(new Error("Clerk did not load."));
        }
      }, 50);
    });
  }

  async function loadClerk() {
    const clerk = await waitForClerk();
    const clerkOptions = window.__internal_ClerkUICtor
      ? { ui: { ClerkUI: window.__internal_ClerkUICtor } }
      : {};
    await clerk.load(clerkOptions);
    return clerk;
  }

  function getClerkUserEmail(user) {
    return (
      user?.primaryEmailAddress?.emailAddress ||
      user?.emailAddresses?.[0]?.emailAddress ||
      ""
    ).toLowerCase();
  }

  function isAllowedAdmin(user) {
    const allowedEmails = (config.adminAllowedEmails || [])
      .map((email) => String(email).trim().toLowerCase())
      .filter(Boolean);

    if (!allowedEmails.length) {
      return true;
    }

    return allowedEmails.includes(getClerkUserEmail(user));
  }

  function configureConvexAuth(clerk) {
    api.setConvexAuth(async () => {
      if (!clerk.session || typeof clerk.session.getToken !== "function") {
        return null;
      }

      try {
        return await clerk.session.getToken({ template: "convex" });
      } catch (error) {
        console.error("Clerk could not provide the Convex JWT token.", error);
        return null;
      }
    });
  }

  function adminErrorMessage(error) {
    const message = String(error?.message || "");

    if (message.includes("Not authenticated") || message.includes("No auth provider")) {
      return "Admin access is signed in, but Convex did not receive a valid Clerk token. Check the Clerk JWT template named convex.";
    }

    if (message.includes("Not authorized")) {
      return "This signed-in Clerk account is not allowed to manage SwissGha Homes.";
    }

    return "This admin data could not be loaded. Please refresh or check the live backend connection.";
  }

  function renderTableError(target, error, colspan) {
    target.innerHTML = `
      <tr>
        <td colspan="${colspan}" class="text-center text-muted py-4">
          ${utils.escapeHtml(adminErrorMessage(error))}
        </td>
      </tr>
    `;
  }

  function mountClerkUserButton(clerk) {
    const target = document.querySelector("[data-clerk-user-button]");
    if (target && typeof clerk.mountUserButton === "function") {
      clerk.mountUserButton(target);
    }
  }

  function mountClerkSignIn(clerk) {
    const target = document.querySelector("#adminSignIn");
    if (!target) return;

    target.innerHTML = "";
    clerk.mountSignIn(target, {
      forceRedirectUrl: getRedirectDestination(),
      signUpForceRedirectUrl: getRedirectDestination(),
      fallbackRedirectUrl: adminUrl("dashboard.html"),
      signUpFallbackRedirectUrl: adminUrl("dashboard.html"),
      routing: "hash",
    });
  }

  async function initAdminAuth() {
    try {
      const clerk = await loadClerk();

      if (!clerk.isSignedIn) {
        api.clearConvexAuth();
        if (isLoginPage()) {
          mountClerkSignIn(clerk);
          return null;
        }

        window.location.href = `login.html?redirect_url=${encodeURIComponent(window.location.href)}`;
        return null;
      }

      if (!isAllowedAdmin(clerk.user)) {
        api.clearConvexAuth();
        showAdminAuthMessage(
          "Access not allowed",
          "This signed-in Clerk user is not on the SwissGha Homes admin list."
        );
        return null;
      }

      configureConvexAuth(clerk);

      if (isLoginPage()) {
        window.location.replace(getRedirectDestination());
        return null;
      }

      document.body.classList.remove("admin-auth-pending");
      document.body.classList.add("admin-auth-ready");
      mountClerkUserButton(clerk);
      return clerk;
    } catch (error) {
      console.error(error);
      showAdminAuthMessage("Admin sign-in unavailable", "Clerk could not load. Check the Clerk script settings.");
      return null;
    }
  }

  function initLogout(clerk) {
    document.querySelectorAll("[data-admin-logout]").forEach((button) => {
      button.addEventListener("click", async () => {
        button.disabled = true;
        api.clearConvexAuth();
        try {
          await clerk.signOut({ redirectUrl: adminUrl("login.html") });
        } catch (error) {
          console.error(error);
          window.location.href = "login.html";
        }
      });
    });
  }

  function initActiveAdminNav() {
    const currentPage = window.location.pathname.split("/").pop();
    document.querySelectorAll("[data-admin-nav]").forEach((link) => {
      if (link.getAttribute("href") === currentPage) {
        link.classList.add("active");
      }
    });
  }

  async function renderDashboard() {
    const statsRoot = document.querySelector("#dashboardStats");
    const recentRoot = document.querySelector("#recentBookingsTable");
    if (!statsRoot || !recentRoot) return;

    statsRoot.innerHTML = '<div class="col-12"><div class="empty-state">Loading dashboard...</div></div>';
    recentRoot.innerHTML = '<tr><td colspan="8" class="text-center text-muted py-4">Loading bookings...</td></tr>';

    let stats;
    try {
      stats = await api.getDashboardStats();
    } catch (error) {
      statsRoot.innerHTML = `<div class="col-12"><div class="empty-state">${utils.escapeHtml(
        adminErrorMessage(error)
      )}</div></div>`;
      renderTableError(recentRoot, error, 8);
      utils.prepareRevealTransitions(document);
      return;
    }

    const statCards = [
      ["Total bookings", stats.totalBookings, "dashboard"],
      ["Confirmed", stats.confirmedBookings, "check-circle"],
      ["Pending", stats.pendingBookings, "clock"],
      ["Revenue expected", utils.formatMoney(stats.revenueExpected), "wallet"],
      ["Deposits paid", utils.formatMoney(stats.depositsPaid), "credit-card"],
      ["Rooms available today", stats.roomsAvailableToday, "bed"],
    ];

    statsRoot.innerHTML = statCards
      .map(
        ([label, value, icon]) => `
          <div class="col-6 col-lg-4">
            <div class="stat-card">
              <div class="d-flex align-items-center justify-content-between gap-3">
                <div>
                  <span>${label}</span>
                  <strong>${value}</strong>
                </div>
                <span class="stat-icon"><i data-lucide="${icon}"></i></span>
              </div>
            </div>
          </div>
        `
      )
      .join("");

    recentRoot.innerHTML = renderBookingsRows(stats.recentBookings || [], false);
    utils.refreshIcons();
    utils.prepareRevealTransitions(document);
  }

  function amenitiesFromText(value) {
    return String(value || "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  function fillRoomForm(room) {
    const form = document.querySelector("#roomForm");
    if (!form) return;

    form.elements.roomTypeId.value = utils.getRoomId(room);
    form.elements.name.value = room.name || "";
    form.elements.description.value = room.description || "";
    form.elements.pricePerNight.value = room.pricePerNight || "";
    form.elements.totalRooms.value = room.totalRooms || "";
    form.elements.maxAdults.value = room.maxAdults || "";
    form.elements.maxChildren.value = room.maxChildren ?? 0;
    form.elements.imageUrl.value = room.imageUrl || "";
    form.elements.amenities.value = (room.amenities || []).join(", ");
    document.querySelector("#roomFormTitle").textContent = "Edit Room Type";
  }

  function resetRoomForm() {
    const form = document.querySelector("#roomForm");
    if (!form) return;

    form.reset();
    form.elements.roomTypeId.value = "";
    form.elements.maxChildren.value = "0";
    document.querySelector("#roomFormTitle").textContent = "Add Room Type";
  }

  async function renderAdminRooms() {
    const table = document.querySelector("#adminRoomsTable");
    const form = document.querySelector("#roomForm");
    if (!table || !form) return;

    let rooms;
    try {
      rooms = await api.getActiveRooms();
    } catch (error) {
      renderTableError(table, error, 6);
      return;
    }

    table.innerHTML = rooms.length
      ? rooms
          .map(
            (room) => `
              <tr>
                <td>
                  <div class="d-flex align-items-center gap-2">
                    <img src="${utils.escapeHtml(room.imageUrl)}" alt="${utils.escapeHtml(
              room.name
            )}" width="64" height="48" style="object-fit: cover; border-radius: 8px;">
                    <strong>${utils.escapeHtml(room.name)}</strong>
                  </div>
                </td>
                <td>${utils.formatMoney(room.pricePerNight)}</td>
                <td>${room.totalRooms}</td>
                <td>${room.maxAdults} adults, ${room.maxChildren} children</td>
                <td><div class="amenity-list">${utils.renderAmenities(room.amenities, true)}</div></td>
                <td>
                  <div class="admin-actions">
                    <button class="btn btn-sm btn-outline-primary" data-room-action="edit" data-room-id="${utils.getRoomId(room)}">
                      <i data-lucide="settings"></i>Edit
                    </button>
                    <button class="btn btn-sm btn-outline-danger" data-room-action="disable" data-room-id="${utils.getRoomId(room)}">
                      <i data-lucide="x-circle"></i>Disable
                    </button>
                  </div>
                </td>
              </tr>
            `
          )
          .join("")
      : '<tr><td colspan="6" class="text-center text-muted py-4">No active rooms yet.</td></tr>';

    utils.refreshIcons();
    utils.prepareRevealTransitions(document);
  }

  function initRoomsAdmin() {
    const form = document.querySelector("#roomForm");
    const table = document.querySelector("#adminRoomsTable");
    if (!form || !table) return;

    renderAdminRooms();

    document.querySelector("#resetRoomForm")?.addEventListener("click", resetRoomForm);

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(form).entries());
      const payload = {
        roomTypeId: data.roomTypeId,
        name: data.name.trim(),
        description: data.description.trim(),
        pricePerNight: Number(data.pricePerNight),
        totalRooms: Number(data.totalRooms),
        maxAdults: Number(data.maxAdults),
        maxChildren: Number(data.maxChildren || 0),
        imageUrl: data.imageUrl.trim(),
        amenities: amenitiesFromText(data.amenities),
      };

      if (payload.roomTypeId) {
        await api.updateRoomType(payload);
      } else {
        delete payload.roomTypeId;
        await api.createRoomType(payload);
      }

      resetRoomForm();
      renderAdminRooms();
    });

    table.addEventListener("click", async (event) => {
      const button = event.target.closest("[data-room-action]");
      if (!button) return;

      const roomId = button.getAttribute("data-room-id");
      const action = button.getAttribute("data-room-action");

      if (action === "edit") {
        const room = await api.getRoomById(roomId);
        if (room) fillRoomForm(room);
      }

      if (action === "disable" && confirm("Disable this room type?")) {
        await api.disableRoomType(roomId);
        renderAdminRooms();
      }
    });
  }

  function renderBookingsRows(bookings, includeActions) {
    if (!bookings.length) {
      return '<tr><td colspan="8" class="text-center text-muted py-4">No bookings found.</td></tr>';
    }

    return bookings
      .map(
        (booking) => `
          <tr>
            <td><strong>${utils.escapeHtml(booking.bookingCode)}</strong></td>
            <td>${utils.escapeHtml(booking.guestName)}</td>
            <td>${utils.escapeHtml(booking.roomName || booking.roomTypeId)}</td>
            <td>${utils.escapeHtml(booking.checkIn)} to ${utils.escapeHtml(booking.checkOut)}</td>
            <td>${utils.formatMoney(booking.totalAmount)}</td>
            <td>${utils.statusBadge(booking.bookingStatus)}</td>
            <td>${utils.statusBadge(booking.paymentStatus)}</td>
            <td>
              ${
                includeActions
                  ? `
                    <div class="admin-actions">
                      <button class="btn btn-sm btn-outline-primary" data-booking-action="view" data-booking-code="${booking.bookingCode}">
                        <i data-lucide="eye"></i>View
                      </button>
                      <button class="btn btn-sm btn-outline-success" data-booking-action="confirm" data-booking-code="${booking.bookingCode}">
                        <i data-lucide="check-circle"></i>Confirm
                      </button>
                      <button class="btn btn-sm btn-outline-danger" data-booking-action="cancel" data-booking-code="${booking.bookingCode}">
                        <i data-lucide="x-circle"></i>Cancel
                      </button>
                      <button class="btn btn-sm btn-outline-secondary" data-booking-action="paid" data-booking-code="${booking.bookingCode}">
                        <i data-lucide="wallet"></i>Fully Paid
                      </button>
                    </div>
                  `
                  : ""
              }
            </td>
          </tr>
        `
      )
      .join("");
  }

  async function renderBookingsAdmin() {
    const table = document.querySelector("#bookingsTable");
    if (!table) return;

    const statusFilter = document.querySelector("#bookingStatusFilter")?.value || "all";
    const searchValue = (document.querySelector("#bookingSearch")?.value || "").toLowerCase();
    let bookings;
    try {
      bookings = await api.getAllBookings();
    } catch (error) {
      renderTableError(table, error, 8);
      return;
    }

    const filteredBookings = bookings.filter((booking) => {
      const matchesStatus = statusFilter === "all" || booking.bookingStatus === statusFilter;
      const matchesSearch =
        !searchValue ||
        booking.guestName.toLowerCase().includes(searchValue) ||
        booking.bookingCode.toLowerCase().includes(searchValue);
      return matchesStatus && matchesSearch;
    });

    table.innerHTML = renderBookingsRows(filteredBookings.reverse(), true);
    utils.refreshIcons();
    utils.prepareRevealTransitions(document);
  }

  async function showBookingDetails(bookingCode) {
    const booking = await api.getBookingByCode(bookingCode);
    if (!booking) return;

    const room = await api.getRoomById(booking.roomTypeId);
    const emailLogs = await api.getEmailLogsByBookingCode(booking.bookingCode);
    const emailLogRows = emailLogs.length
      ? emailLogs
          .slice()
          .sort((a, b) => Number(a.createdAt || 0) - Number(b.createdAt || 0))
          .map(
            (emailLog) => `
              <div class="summary-row">
                <span>${utils.escapeHtml(emailLog.emailType.replaceAll("_", " "))}</span>
                <span>
                  ${utils.statusBadge(emailLog.status)}
                  <small class="d-block text-muted mt-1">${utils.escapeHtml(emailLog.subject)}</small>
                  <small class="d-block text-muted">${utils.formatDateTime(
                    emailLog.sentAt || emailLog.scheduledFor || emailLog.createdAt
                  )}</small>
                </span>
              </div>
            `
          )
          .join("")
      : '<div class="summary-row"><span>Email logs</span><span>No email activity yet</span></div>';
    const target = document.querySelector("#bookingModalBody");
    target.innerHTML = `
      <div class="summary-row"><span>Booking code</span><span>${utils.escapeHtml(booking.bookingCode)}</span></div>
      <div class="summary-row"><span>Guest</span><span>${utils.escapeHtml(booking.guestName)}</span></div>
      <div class="summary-row"><span>Phone</span><span>${utils.escapeHtml(booking.guestPhone)}</span></div>
      <div class="summary-row"><span>Email</span><span>${utils.escapeHtml(booking.guestEmail)}</span></div>
      <div class="summary-row"><span>Country</span><span>${utils.escapeHtml(booking.country)}</span></div>
      <div class="summary-row"><span>Room</span><span>${utils.escapeHtml(room?.name || booking.roomName || "Room")}</span></div>
      <div class="summary-row"><span>Dates</span><span>${utils.escapeHtml(booking.checkIn)} to ${utils.escapeHtml(
      booking.checkOut
    )}</span></div>
      <div class="summary-row"><span>Guests</span><span>${booking.adults} adults, ${booking.children} children</span></div>
      <div class="summary-row"><span>Rooms</span><span>${booking.numberOfRooms || 1}</span></div>
      <div class="summary-row"><span>Total</span><span>${utils.formatMoney(booking.totalAmount)}</span></div>
      <div class="summary-row"><span>Deposit</span><span>${utils.formatMoney(booking.depositAmount)}</span></div>
      <div class="summary-row"><span>Balance</span><span>${utils.formatMoney(booking.balanceAmount)}</span></div>
      <div class="summary-row"><span>Booking email</span><span>${utils.statusBadge(booking.bookingEmailStatus || "not_sent")}</span></div>
      <div class="summary-row"><span>Deposit email</span><span>${utils.statusBadge(booking.depositEmailStatus || "not_sent")}</span></div>
      <div class="summary-row"><span>Reminder email</span><span>${utils.statusBadge(booking.reminderEmailStatus || "not_sent")}</span></div>
      <div class="summary-row"><span>Reminder scheduled</span><span>${utils.formatDateTime(booking.reminderScheduledFor)}</span></div>
      <div class="summary-row"><span>Special request</span><span>${utils.escapeHtml(booking.specialRequest || "None")}</span></div>
      <h3 class="h6 fw-bold mt-4 mb-2">Email Activity</h3>
      ${emailLogRows}
    `;

    new bootstrap.Modal(document.querySelector("#bookingModal")).show();
  }

  function initBookingsAdmin() {
    const table = document.querySelector("#bookingsTable");
    if (!table) return;

    renderBookingsAdmin();
    document.querySelector("#bookingStatusFilter")?.addEventListener("change", renderBookingsAdmin);
    document.querySelector("#bookingSearch")?.addEventListener("input", renderBookingsAdmin);

    table.addEventListener("click", async (event) => {
      const button = event.target.closest("[data-booking-action]");
      if (!button) return;

      const bookingCode = button.getAttribute("data-booking-code");
      const action = button.getAttribute("data-booking-action");

      if (action === "view") {
        showBookingDetails(bookingCode);
      }

      if (action === "confirm") {
        await api.updateBookingStatus({ bookingCode, bookingStatus: "confirmed" });
        renderBookingsAdmin();
      }

      if (action === "cancel" && confirm("Cancel this booking?")) {
        await api.updateBookingStatus({ bookingCode, bookingStatus: "cancelled" });
        renderBookingsAdmin();
      }

      if (action === "paid") {
        await api.updatePaymentStatus({ bookingCode, paymentStatus: "fully_paid" });
        renderBookingsAdmin();
      }
    });
  }

  async function populateRoomOptions(selector) {
    const select = document.querySelector(selector);
    if (!select) return;

    const rooms = await api.getActiveRooms();
    select.innerHTML = rooms
      .map((room) => `<option value="${utils.getRoomId(room)}">${utils.escapeHtml(room.name)}</option>`)
      .join("");
  }

  async function renderBlockedDates() {
    const table = document.querySelector("#blockedDatesTable");
    if (!table) return;

    let blockedDates;
    let rooms;
    try {
      [blockedDates, rooms] = await Promise.all([api.getBlockedDates(), api.getActiveRooms()]);
    } catch (error) {
      renderTableError(table, error, 5);
      return;
    }

    const roomNames = new Map(rooms.map((room) => [utils.getRoomId(room), room.name]));

    table.innerHTML = blockedDates.length
      ? blockedDates
          .map(
            (blockedDate) => `
              <tr>
                <td>${utils.escapeHtml(roomNames.get(blockedDate.roomTypeId) || blockedDate.roomTypeId)}</td>
                <td>${utils.escapeHtml(blockedDate.startDate)}</td>
                <td>${utils.escapeHtml(blockedDate.endDate)}</td>
                <td>${utils.escapeHtml(blockedDate.reason)}</td>
                <td>
                  <button class="btn btn-sm btn-outline-danger" data-blocked-action="remove" data-blocked-id="${utils.getRoomId(
                    blockedDate
                  )}">
                    <i data-lucide="x-circle"></i>Remove
                  </button>
                </td>
              </tr>
            `
          )
          .join("")
      : '<tr><td colspan="5" class="text-center text-muted py-4">No blocked dates yet.</td></tr>';

    utils.refreshIcons();
    utils.prepareRevealTransitions(document);
  }

  async function initCalendarAdmin() {
    const form = document.querySelector("#blockedDateForm");
    const table = document.querySelector("#blockedDatesTable");
    if (!form || !table) return;

    await populateRoomOptions("#blockedRoomTypeId");
    await renderBlockedDates();

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(form).entries());

      if (!data.startDate || !data.endDate || data.startDate >= data.endDate) {
        alert("End date must be after start date.");
        return;
      }

      await api.createBlockedDate({
        roomTypeId: data.roomTypeId,
        startDate: data.startDate,
        endDate: data.endDate,
        reason: data.reason.trim(),
      });
      form.reset();
      await populateRoomOptions("#blockedRoomTypeId");
      renderBlockedDates();
    });

    table.addEventListener("click", async (event) => {
      const button = event.target.closest("[data-blocked-action]");
      if (!button) return;

      await api.removeBlockedDate(button.getAttribute("data-blocked-id"));
      renderBlockedDates();
    });
  }

  document.addEventListener("DOMContentLoaded", async () => {
    const clerk = await initAdminAuth();
    if (!clerk) {
      utils.refreshIcons();
      return;
    }

    initLogout(clerk);
    initActiveAdminNav();
    renderDashboard();
    initRoomsAdmin();
    initBookingsAdmin();
    initCalendarAdmin();
  });
})();
