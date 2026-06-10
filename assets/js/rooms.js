(function () {
  "use strict";

  const { api, utils } = window.SwissGha;

  async function renderHomeRooms() {
    const target = document.querySelector("#featuredRooms");
    if (!target) return;

    target.innerHTML = '<div class="empty-state">Loading rooms...</div>';
    const rooms = await api.getActiveRooms();
    target.innerHTML = rooms.slice(0, 3).map((room) => utils.roomCard(room)).join("");
    utils.refreshIcons();
    utils.prepareRevealTransitions(target);
  }

  async function renderRoomsPage() {
    const target = document.querySelector("#roomsList");
    if (!target) return;

    target.innerHTML = '<div class="empty-state">Loading rooms...</div>';
    const rooms = await api.getActiveRooms();

    if (!rooms.length) {
      target.innerHTML = '<div class="empty-state">No active rooms are available yet.</div>';
      return;
    }

    target.innerHTML = rooms.map((room) => utils.roomCard(room)).join("");
    utils.refreshIcons();
    utils.prepareRevealTransitions(target);
  }

  function renderRoomDetails(room) {
    const gallery = room.gallery?.length ? room.gallery : [room.imageUrl];
    utils.setHtml(
      "#roomGallery",
      `
        <img class="details-gallery-main" src="${utils.escapeHtml(gallery[0])}" alt="${utils.escapeHtml(room.name)}">
        <div class="details-thumb-grid">
          ${gallery
            .slice(0, 3)
            .map(
              (imageUrl) =>
                `<img src="${utils.escapeHtml(imageUrl)}" alt="${utils.escapeHtml(room.name)} room view" loading="lazy">`
            )
            .join("")}
        </div>
      `
    );

    utils.setHtml(
      "#roomDetailContent",
      `
        <p class="section-kicker">Room details</p>
        <h1 class="section-title">${utils.escapeHtml(room.name)}</h1>
        <p class="room-price fs-4">${utils.formatMoney(room.pricePerNight)} <span>/ night</span></p>
        <p class="section-lead mb-4">${utils.escapeHtml(room.description)}</p>
        <div class="d-flex flex-wrap gap-3 mb-4">
          <p class="icon-line"><i data-lucide="users"></i>${room.maxAdults} adults, ${room.maxChildren} children</p>
          <p class="icon-line"><i data-lucide="bed"></i>${room.totalRooms} rooms in this type</p>
          <p class="icon-line"><i data-lucide="wallet"></i>30% deposit</p>
        </div>
        <div class="amenity-list mb-4">${utils.renderAmenities(room.amenities)}</div>
        <div class="d-flex flex-wrap gap-2">
          <a class="btn btn-primary" id="detailBookButton" href="booking.html?roomTypeId=${utils.getRoomId(room)}">
            <i data-lucide="calendar"></i>Book Now
          </a>
          <a class="btn btn-outline-primary" target="_blank" rel="noopener" href="${utils.generateWhatsAppLink(
            `Hello SwissGha Homes, I would like to ask about the ${room.name}.`
          )}">
            <i data-lucide="message-circle"></i>WhatsApp Inquiry
          </a>
        </div>
      `
    );

    utils.refreshIcons();
    utils.prepareRevealTransitions(document.querySelector("#roomDetailPage"));
  }

  function fillDetailsFormFromQuery() {
    const params = utils.getQueryParams();
    const form = document.querySelector("#roomAvailabilityForm");
    if (!form) return;

    ["checkIn", "checkOut", "adults", "children", "rooms"].forEach((fieldName) => {
      const field = form.elements[fieldName];
      if (field && params[fieldName]) {
        field.value = params[fieldName];
      }
    });
  }

  async function renderDetailsPage() {
    const detailRoot = document.querySelector("#roomDetailPage");
    if (!detailRoot) return;

    const params = utils.getQueryParams();
    const roomTypeId = params.roomTypeId || params.id;
    const rooms = await api.getActiveRooms();
    const room = roomTypeId
      ? await api.getRoomById(roomTypeId)
      : rooms[0];

    if (!room) {
      detailRoot.innerHTML = '<div class="empty-state">This room could not be found.</div>';
      return;
    }

    renderRoomDetails(room);
    fillDetailsFormFromQuery();

    const form = document.querySelector("#roomAvailabilityForm");
    const result = document.querySelector("#roomAvailabilityResult");
    const bookButton = document.querySelector("#detailBookButton");

    form?.addEventListener("submit", async (event) => {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(form).entries());
      const validation = utils.validateStay(data);

      if (!validation.ok) {
        result.innerHTML = `<div class="alert alert-warning mb-0">${utils.escapeHtml(validation.message)}</div>`;
        return;
      }

      result.innerHTML = '<div class="alert alert-light border mb-0">Checking availability...</div>';
      const availableRooms = await api.getAvailableRooms(data);
      const matchingRoom = availableRooms.find((item) => utils.getRoomId(item) === utils.getRoomId(room));

      if (!matchingRoom) {
        result.innerHTML = `
          <div class="alert alert-danger mb-0">
            This room type is fully booked for those dates. Please try different dates or contact us on WhatsApp.
          </div>
        `;
        return;
      }

      const bookingQuery = utils.buildQuery({
        roomTypeId: utils.getRoomId(room),
        ...data,
      });
      bookButton.href = `booking.html?${bookingQuery}`;
      result.innerHTML = `
        <div class="alert alert-success mb-0">
          ${matchingRoom.availableCount} ${utils.escapeHtml(room.name)}${
            matchingRoom.availableCount === 1 ? "" : "s"
          } available. Total: ${utils.formatMoney(matchingRoom.totalAmount)}. Deposit: ${utils.formatMoney(
        matchingRoom.depositAmount
      )}.
        </div>
      `;
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    renderHomeRooms();
    renderRoomsPage();
    renderDetailsPage();
  });
})();
