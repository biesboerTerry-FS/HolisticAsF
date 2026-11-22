import { layout, heading, paragraph, button, detailRows, esc } from './layout.js';

const money = (n) => `$${Number(n || 0).toFixed(2)}`;

// 1. Storefront order confirmation
export function orderConfirmation({ name, items = [], total, orderId, appName = 'Store' }) {
  const rows = items.map((i) => [i.name, `${i.quantity || 1} × ${money(i.price)}`]);
  rows.push(['Total', money(total)]);
  rows.push(['Order', `#${orderId}`]);
  return layout({
    title: `Your ${appName} order is confirmed`,
    preheader: `Thanks ${name || 'there'} — we're getting your order ready.`,
    appName,
    bodyHtml: `${heading('Order confirmed')}${paragraph(`Hi ${name || 'there'}, thanks for your order. Here's a summary:`)}${detailRows(rows)}${paragraph('You can track progress from your account page.')}`,
  });
}

// 2. Test-mode payment receipt — explicitly marked demo
export function paymentReceipt({ name, amount, orderId, appName = 'Store', last4 = '4242' }) {
  return layout({
    title: `Test payment receipt — ${appName}`,
    preheader: 'Demo payment confirmation (test mode).',
    appName,
    demo: true,
    bodyHtml: `${heading('Payment received (test)')}${paragraph(`Hi ${name || 'there'}, this is a simulated receipt for a test-mode payment.`)}${detailRows([
      ['Amount', money(amount)], ['Order', `#${orderId}`], ['Card', `•••• ${last4}`], ['Status', 'Paid (test)'],
    ])}${paragraph('No real charge was made.')}`,
  });
}

// 3. QuickStay booking confirmation
export function bookingConfirmation({ name, room, checkIn, checkOut, bookingId }) {
  return layout({
    title: 'Your stay is confirmed',
    preheader: `See you soon, ${name || 'guest'}!`,
    appName: 'QuickStay',
    bodyHtml: `${heading('Booking confirmed')}${paragraph(`Hi ${name || 'there'}, your room is booked.`)}${detailRows([
      ['Room', room], ['Check in', checkIn], ['Check out', checkOut], ['Booking', `#${bookingId}`],
    ])}${paragraph('You can manage your booking from your profile.')}`,
  });
}

// 4. QuickStay check-in reminder
export function checkInReminder({ name, room, checkIn, address }) {
  return layout({
    title: 'Check-in reminder',
    preheader: `Your ${room || 'room'} is ready soon.`,
    appName: 'QuickStay',
    bodyHtml: `${heading('Your check-in is coming up')}${paragraph(`Hi ${name || 'there'}, a reminder for your upcoming stay.`)}${detailRows([
      ['Room', room], ['Check in', checkIn], ['Address', address || 'See your booking'],
    ])}${paragraph('We look forward to hosting you.')}`,
  });
}

// 5. Prescripto appointment confirmation
export function appointmentConfirmation({ name, doctor, date, time, appointmentId }) {
  return layout({
    title: 'Appointment confirmed',
    preheader: `Your visit with ${doctor || 'your doctor'} is booked.`,
    appName: 'Prescripto',
    bodyHtml: `${heading('Appointment confirmed')}${paragraph(`Hi ${name || 'there'}, your appointment is set.`)}${detailRows([
      ['Doctor', doctor], ['Date', date], ['Time', time], ['Reference', `#${appointmentId}`],
    ])}${paragraph('Please arrive 10 minutes early.')}`,
  });
}

// 6. Welcome
export function welcome({ name, appName = 'thatDevTerry', ctaUrl }) {
  return layout({
    title: `Welcome to ${appName}`,
    preheader: "We're glad you're here.",
    appName,
    bodyHtml: `${heading(`Welcome${name ? `, ${name}` : ''}!`)}${paragraph(`Thanks for joining ${appName}. Explore everything the app has to offer.`)}${ctaUrl ? button('Get started', ctaUrl) : ''}`,
  });
}

// 7. Password reset
export function passwordReset({ name, resetUrl }) {
  return layout({
    title: 'Reset your password',
    preheader: 'Use the link to choose a new password.',
    bodyHtml: `${heading('Password reset')}${paragraph(`Hi ${name || 'there'}, we received a request to reset your password.`)}${button('Reset password', resetUrl)}${paragraph('If you did not request this, you can ignore this email.')}`,
  });
}

// 8. Time-off decision
export function timeOffDecision({ name, startDate, endDate, approved }) {
  return layout({
    title: `Time off ${approved ? 'approved' : 'declined'}`,
    preheader: `Your request for ${startDate} was ${approved ? 'approved' : 'declined'}.`,
    appName: 'People Ops',
    bodyHtml: `${heading(`Request ${approved ? 'approved' : 'declined'}`)}${paragraph(`Hi ${name || 'there'}, your time-off request has been reviewed.`)}${detailRows([
      ['From', startDate], ['To', endDate], ['Status', approved ? 'Approved' : 'Declined'],
    ])}`,
  });
}

// 9. Admin: new order/booking notification
export function adminNewOrder({ kind = 'order', id, total, customer }) {
  return layout({
    title: `New ${kind}: #${id}`,
    preheader: `A new ${kind} needs attention.`,
    appName: 'Ops',
    bodyHtml: `${heading(`New ${kind}`)}${detailRows([
      ['Reference', `#${id}`], ['Customer', customer || 'Guest'], ['Value', money(total)],
    ])}${paragraph('Open the admin dashboard to review it.')}`,
  });
}

// 10. Low-stock alert
export function lowStock({ items = [] }) {
  const rows = items.map((i) => [i.name, `Qty ${i.stock}`]);
  return layout({
    title: 'Low stock alert',
    preheader: `${items.length} item(s) are running low.`,
    appName: 'Ops',
    bodyHtml: `${heading('Low stock')}${paragraph('The following items need restocking:')}${detailRows(rows)}`,
  });
}
