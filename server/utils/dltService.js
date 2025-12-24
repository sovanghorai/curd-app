// Placeholder DLT/SMS sender. Replace the body of `sendSMS` with your provider's API call.

export async function sendSMS(phone, message) {
  // TODO: integrate with actual DLT-compliant SMS provider here.
  // Example: call provider HTTP API and handle responses.
  console.log(`DLT SMS to ${phone}: ${message}`);
  return Promise.resolve({ success: true });
}

export async function sendOTPViaDLT(phone, otp) {
  const message = `Your verification code is ${otp}. It expires in 5 minutes.`;
  return sendSMS(phone, message);
}
