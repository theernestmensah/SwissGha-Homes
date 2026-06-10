(function () {
  "use strict";

  const { api, utils } = window.SwissGha;

  function fillSearchAgainForm(params) {
    const form = document.querySelector("#searchAgainForm");
    if (!form) return;

    Object.entries(params).forEach(([key, value]) => {
      const field = form.elements[key];
      if (field) {
        field.value = value;
      }
    });
  }

  function renderSearchSummary(params, nights) {
    utils.setHtml(
      "#availabilitySummary",
      `
        <div class="summary-row"><span>Check-in</span><span>${utils.escapeHtml(params.checkIn)}</span></div>
        <div class="summary-row"><span>Check-out</span><span>${utils.escapeHtml(params.checkOut)}</span></div>
        <div class="summary-row"><span>Nights</span><span>${nights}</span></div>
        <div class="summary-row"><span>Guests</span><span>${Number(params.adults || 1)} adult${
        Number(params.adults || 1) === 1 ? "" : "s"
      }, ${Number(params.children || 0)} child${Number(params.children || 0) === 1 ? "" : "ren"}</span></div>
        <div class="summary-row"><span>Rooms</span><span>${Number(params.rooms || 1)}</span></div>
      `
    );
  }

  async function renderAvailability() {
    const target = document.querySelector("#availabilityResults");
    if (!target) return;

    const params = {
      checkIn: "",
      checkOut: "",
      adults: "1",
      children: "0",
      rooms: "1",
      ...utils.getQueryParams(),
    };
    const validation = utils.validateStay(params);

    fillSearchAgainForm(params);

    if (!validation.ok) {
      target.innerHTML = `<div class="empty-state">${utils.escapeHtml(validation.message)}</div>`;
      renderSearchSummary(params, validation.nights);
      return;
    }

    renderSearchSummary(params, validation.nights);
    target.innerHTML = '<div class="empty-state">Checking available rooms...</div>';

    const rooms = await api.getAvailableRooms(params);

    if (!rooms.length) {
      target.innerHTML = `
        <div class="empty-state">
          <i data-lucide="x-circle"></i>
          <h2 class="h5 mt-3">No matching rooms available</h2>
          <p class="mb-3">Please adjust your dates or room count, or contact SwissGha Homes directly.</p>
          <a class="btn btn-primary" target="_blank" rel="noopener" href="${utils.generateWhatsAppLink(
            "Hello SwissGha Homes, I need help finding available rooms."
          )}">
            <i data-lucide="message-circle"></i>Chat on WhatsApp
          </a>
        </div>
      `;
      utils.refreshIcons();
      utils.prepareRevealTransitions(target);
      return;
    }

    target.innerHTML = rooms
      .map(
        (room) => `
          <div class="col-12">
            ${utils.roomCard(room, {
              showAvailability: true,
              query: params,
            })}
          </div>
        `
      )
      .join("");
    utils.refreshIcons();
    utils.prepareRevealTransitions(target);
  }

  document.addEventListener("DOMContentLoaded", renderAvailability);
})();
