(function () {
  "use strict";

  const { api, utils } = window.SwissGha;

  window.initializePaystackPayment = function initializePaystackPayment(booking) {
    const publicKey = window.SwissGha.config.paystackPublicKey;

    if (!publicKey) {
      return new Promise((resolve) => {
        setTimeout(() => {
          resolve({
            status: "success",
            reference: `SGH-PAY-${Date.now()}`,
          });
        }, 900);
      });
    }

    if (!window.PaystackPop) {
      return Promise.reject(new Error("Paystack could not be loaded. Please check your connection."));
    }

    return new Promise((resolve, reject) => {
      const paystack = new window.PaystackPop();
      const reference = `SGH-${booking.bookingCode}-${Date.now()}`;

      paystack.newTransaction({
        key: publicKey,
        email: booking.guestEmail,
        amount: Math.round(Number(booking.depositAmount || 0) * 100),
        currency: "GHS",
        reference,
        metadata: {
          bookingCode: booking.bookingCode,
          guestName: booking.guestName,
          roomName: booking.roomName,
        },
        onSuccess: (transaction) => {
          resolve({
            status: "success",
            reference: transaction.reference,
          });
        },
        onCancel: () => {
          reject(new Error("Payment was cancelled."));
        },
        onError: (error) => {
          reject(error);
        },
      });
    });
  };

  async function renderPaymentPage() {
    const target = document.querySelector("#paymentDetails");
    const button = document.querySelector("#payDepositButton");
    if (!target || !button) return;

    const params = utils.getQueryParams();
    const bookingCode = params.bookingCode || sessionStorage.getItem("sgh_last_booking_code");

    if (!bookingCode) {
      target.innerHTML = '<div class="empty-state">No booking code was provided.</div>';
      button.disabled = true;
      return;
    }

    const booking = await api.getBookingByCode(bookingCode);
    if (!booking) {
      target.innerHTML = '<div class="empty-state">This booking could not be found.</div>';
      button.disabled = true;
      return;
    }

    const room = await api.getRoomById(booking.roomTypeId);
    const paystackReadiness = await api.getPaystackReadiness();
    target.innerHTML = `
      <div class="summary-row"><span>Booking code</span><span>${utils.escapeHtml(booking.bookingCode)}</span></div>
      <div class="summary-row"><span>Guest name</span><span>${utils.escapeHtml(booking.guestName)}</span></div>
      <div class="summary-row"><span>Room</span><span>${utils.escapeHtml(room?.name || booking.roomName || "Room")}</span></div>
      <div class="summary-row"><span>Total amount</span><span>${utils.formatMoney(booking.totalAmount)}</span></div>
      <div class="summary-row"><span>Deposit amount</span><span>${utils.formatMoney(booking.depositAmount)}</span></div>
      <div class="summary-row"><span>Balance at hotel</span><span>${utils.formatMoney(booking.balanceAmount)}</span></div>
      ${
        paystackReadiness.ready
          ? ""
          : `<div class="alert alert-warning mt-3 mb-0">Online payment is not active yet. Please contact SwissGha Homes to complete your deposit.</div>`
      }
    `;
    utils.prepareRevealTransitions(target);

    if (!paystackReadiness.ready) {
      button.disabled = true;
      button.innerHTML = '<i data-lucide="settings"></i>Payment Setup Pending';
      utils.refreshIcons();
      return;
    }

    button.addEventListener("click", async () => {
      button.disabled = true;
      button.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Processing';

      try {
        const result = await window.initializePaystackPayment(booking);
        if (result.status !== "success") {
          throw new Error("Payment was not successful.");
        }

        await api.verifyPaystackPayment({
          bookingCode: booking.bookingCode,
          reference: result.reference,
          expectedAmount: Number(booking.depositAmount || 0),
        });

        window.location.href = `confirmation.html?bookingCode=${encodeURIComponent(booking.bookingCode)}`;
      } catch (error) {
        console.error(error);
        alert(error.message || "Payment could not be completed. Please try again.");
        button.disabled = false;
        button.innerHTML = '<i data-lucide="credit-card"></i>Pay Deposit';
        utils.refreshIcons();
      }
    });

    utils.refreshIcons();
  }

  document.addEventListener("DOMContentLoaded", renderPaymentPage);
})();
