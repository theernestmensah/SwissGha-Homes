(function () {
  "use strict";

  const { api, utils } = window.SwissGha;

  async function populateRoomSelect(selectedRoomId) {
    const select = document.querySelector("#roomTypeId");
    if (!select) return [];

    const rooms = await api.getActiveRooms();
    select.innerHTML = rooms
      .map(
        (room) =>
          `<option value="${utils.getRoomId(room)}" ${utils.getRoomId(room) === selectedRoomId ? "selected" : ""}>
            ${utils.escapeHtml(room.name)} - ${utils.formatMoney(room.pricePerNight)} / night
          </option>`
      )
      .join("");
    return rooms;
  }

  function fillBookingForm(params) {
    const form = document.querySelector("#bookingForm");
    if (!form) return;

    Object.entries(params).forEach(([key, value]) => {
      const field = form.elements[key] || (key === "rooms" ? form.elements.numberOfRooms : null);
      if (field && value) {
        field.value = value;
      }
    });
  }

  async function updateBookingSummary() {
    const form = document.querySelector("#bookingForm");
    const target = document.querySelector("#bookingSummary");
    if (!form || !target) return;

    const data = Object.fromEntries(new FormData(form).entries());
    const room = await api.getRoomById(data.roomTypeId);
    const validation = utils.validateStay({
      checkIn: data.checkIn,
      checkOut: data.checkOut,
      adults: data.adults,
      rooms: data.numberOfRooms,
    });

    if (!room || !validation.ok) {
      target.innerHTML = `
        <div class="summary-row"><span>Room</span><span>Choose room and dates</span></div>
        <div class="summary-row"><span>Total</span><span>${utils.formatMoney(0)}</span></div>
      `;
      return;
    }

    const amounts = utils.calculateAmounts(room, data.checkIn, data.checkOut, data.numberOfRooms);
    target.innerHTML = `
      <div class="summary-row"><span>Room</span><span>${utils.escapeHtml(room.name)}</span></div>
      <div class="summary-row"><span>Price per night</span><span>${utils.formatMoney(room.pricePerNight)}</span></div>
      <div class="summary-row"><span>Nights</span><span>${amounts.numberOfNights}</span></div>
      <div class="summary-row"><span>Rooms</span><span>${Number(data.numberOfRooms || 1)}</span></div>
      <div class="summary-row"><span>Total amount</span><span>${utils.formatMoney(amounts.totalAmount)}</span></div>
      <div class="summary-row"><span>Deposit required</span><span>${utils.formatMoney(amounts.depositAmount)}</span></div>
      <div class="summary-row"><span>Balance at hotel</span><span>${utils.formatMoney(amounts.balanceAmount)}</span></div>
    `;
    utils.prepareRevealTransitions(target);
  }

  function validateBookingForm(data) {
    const requiredFields = [
      ["guestName", "Full name is required."],
      ["guestPhone", "Phone number is required."],
      ["guestEmail", "Email address is required."],
      ["country", "Country is required."],
      ["roomTypeId", "Please choose a room type."],
    ];

    for (const [fieldName, message] of requiredFields) {
      if (!String(data[fieldName] || "").trim()) {
        return { ok: false, message };
      }
    }

    if (!/^\S+@\S+\.\S+$/.test(data.guestEmail)) {
      return { ok: false, message: "Please enter a valid email address." };
    }

    const stayValidation = utils.validateStay({
      checkIn: data.checkIn,
      checkOut: data.checkOut,
      adults: data.adults,
      rooms: data.numberOfRooms,
    });

    if (!stayValidation.ok) {
      return stayValidation;
    }

    return { ok: true, message: "" };
  }

  async function initBookingPage() {
    const form = document.querySelector("#bookingForm");
    if (!form) return;

    const params = utils.getQueryParams();
    await populateRoomSelect(params.roomTypeId);
    fillBookingForm(params);
    await updateBookingSummary();

    form.querySelectorAll("input, select, textarea").forEach((field) => {
      field.addEventListener("change", updateBookingSummary);
      field.addEventListener("input", updateBookingSummary);
    });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(form).entries());
      const validation = validateBookingForm(data);

      if (!validation.ok) {
        alert(validation.message);
        return;
      }

      const submitButton = form.querySelector('button[type="submit"]');
      submitButton.disabled = true;
      submitButton.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Creating booking';

      try {
        const booking = await api.createBooking({
          ...data,
          adults: Number(data.adults),
          children: Number(data.children || 0),
          numberOfRooms: Number(data.numberOfRooms || 1),
        });
        sessionStorage.setItem("sgh_last_booking_code", booking.bookingCode);
        window.location.href = `payment.html?bookingCode=${encodeURIComponent(booking.bookingCode)}`;
      } catch (error) {
        console.error(error);
        alert("The booking could not be created. Please try again.");
        submitButton.disabled = false;
        submitButton.innerHTML = '<i data-lucide="calendar"></i>Continue to Deposit';
        utils.refreshIcons();
      }
    });
  }

  async function initConfirmationPage() {
    const root = document.querySelector("#confirmationDetails");
    if (!root) return;

    const params = utils.getQueryParams();
    const bookingCode = params.bookingCode || sessionStorage.getItem("sgh_last_booking_code");
    if (!bookingCode) {
      root.innerHTML = '<div class="empty-state">No booking code was provided.</div>';
      return;
    }

    const booking = await api.getBookingByCode(bookingCode);
    if (!booking) {
      root.innerHTML = '<div class="empty-state">This booking could not be found.</div>';
      return;
    }

    const room = await api.getRoomById(booking.roomTypeId);
    const nights = utils.calculateNights(booking.checkIn, booking.checkOut);
    const whatsAppMessage = `Hello SwissGha Homes, I have completed a booking. My booking code is ${booking.bookingCode}.`;

    root.innerHTML = `
      <div class="text-center mb-4">
        <span class="confirmation-mark"><i data-lucide="check-circle"></i></span>
        <h1 class="section-title mb-2">Booking Confirmed</h1>
        <p class="section-lead mx-auto">Your deposit has been recorded for ${utils.escapeHtml(
          room?.name || booking.roomName || "your room"
        )}.</p>
      </div>
      <div class="summary-card mx-auto" style="max-width: 720px;">
        <div class="summary-row"><span>Booking code</span><span>${utils.escapeHtml(booking.bookingCode)}</span></div>
        <div class="summary-row"><span>Guest name</span><span>${utils.escapeHtml(booking.guestName)}</span></div>
        <div class="summary-row"><span>Room type</span><span>${utils.escapeHtml(room?.name || booking.roomName || "Room")}</span></div>
        <div class="summary-row"><span>Check-in</span><span>${utils.escapeHtml(booking.checkIn)}</span></div>
        <div class="summary-row"><span>Check-out</span><span>${utils.escapeHtml(booking.checkOut)}</span></div>
        <div class="summary-row"><span>Nights</span><span>${nights}</span></div>
        <div class="summary-row"><span>Total amount</span><span>${utils.formatMoney(booking.totalAmount)}</span></div>
        <div class="summary-row"><span>Deposit paid</span><span>${utils.formatMoney(booking.depositAmount)}</span></div>
        <div class="summary-row"><span>Balance</span><span>${utils.formatMoney(booking.balanceAmount)}</span></div>
        <div class="d-grid d-sm-flex gap-2 mt-4">
          <a class="btn btn-primary flex-fill" target="_blank" rel="noopener" href="${utils.generateWhatsAppLink(
            whatsAppMessage
          )}">
            <i data-lucide="message-circle"></i>Contact Hotel
          </a>
          <a class="btn btn-outline-primary flex-fill" href="rooms.html">
            <i data-lucide="bed"></i>View Rooms
          </a>
        </div>
      </div>
    `;
    utils.refreshIcons();
  }

  document.addEventListener("DOMContentLoaded", () => {
    initBookingPage();
    initConfirmationPage();
  });
})();
