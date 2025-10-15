// backend/utils/emailService.js
const nodemailer = require('nodemailer');

// Create transporter
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  secure: false, // true for 465, false for others
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// Send email function
const sendEmail = async (options) => {
  try {
    const mailOptions = {
      from: `${options.fromName || 'Doctor Finder'} <${process.env.EMAIL_FROM}>`,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Email sending failed:', error);
    return { success: false, error: error.message };
  }
};

// Appointment confirmation email
exports.sendAppointmentConfirmation = async (appointment, patient, doctor) => {
  const date = new Date(appointment.appointmentDate).toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #4F46E5; color: white; padding: 20px; text-align: center; }
        .content { background: #f9f9f9; padding: 20px; margin-top: 20px; }
        .details { background: white; padding: 15px; margin: 15px 0; border-left: 4px solid #4F46E5; }
        .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
        .button { display: inline-block; padding: 10px 20px; background: #4F46E5; color: white; text-decoration: none; border-radius: 5px; margin-top: 15px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Appointment Confirmed! ✅</h1>
        </div>
        <div class="content">
          <p>Dear ${patient.name},</p>
          <p>Your appointment has been confirmed with <strong>Dr. ${doctor.userDetails?.name}</strong>.</p>
          
          <div class="details">
            <h3>Appointment Details:</h3>
            <p><strong>Date:</strong> ${date}</p>
            <p><strong>Time:</strong> ${appointment.timeSlot.startTime} - ${appointment.timeSlot.endTime}</p>
            <p><strong>Doctor:</strong> Dr. ${doctor.userDetails?.name}</p>
            <p><strong>Specialization:</strong> ${doctor.specialization}</p>
            <p><strong>Clinic:</strong> ${doctor.clinicName || 'N/A'}</p>
            <p><strong>Consultation Fee:</strong> ₹${doctor.fees.consultation}</p>
          </div>

          <p><strong>Important:</strong> Please arrive 10 minutes before your scheduled time.</p>
          <p>If you need to reschedule or cancel, please do so at least 24 hours in advance.</p>

          <a href="${process.env.FRONTEND_URL}/appointments/${appointment._id}" class="button">View Appointment</a>
        </div>
        <div class="footer">
          <p>This is an automated email. Please do not reply.</p>
          <p>&copy; 2024 Doctor Finder Platform. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return await sendEmail({
    to: patient.email,
    subject: 'Appointment Confirmation - Doctor Finder',
    html
  });
};

// Appointment request notification for doctor
exports.sendAppointmentRequestToDoctor = async (appointment, patient, doctor) => {
  const date = new Date(appointment.appointmentDate).toLocaleDateString('en-IN');

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #10B981; color: white; padding: 20px; text-align: center; }
        .content { background: #f9f9f9; padding: 20px; margin-top: 20px; }
        .details { background: white; padding: 15px; margin: 15px 0; border-left: 4px solid #10B981; }
        .button { display: inline-block; padding: 10px 20px; background: #10B981; color: white; text-decoration: none; border-radius: 5px; margin: 5px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>New Appointment Request 📋</h1>
        </div>
        <div class="content">
          <p>Dear Dr. ${doctor.userDetails?.name},</p>
          <p>You have received a new appointment request.</p>
          
          <div class="details">
            <h3>Patient Details:</h3>
            <p><strong>Name:</strong> ${patient.name}</p>
            <p><strong>Phone:</strong> ${patient.phone}</p>
            <p><strong>Date:</strong> ${date}</p>
            <p><strong>Time:</strong> ${appointment.timeSlot.startTime} - ${appointment.timeSlot.endTime}</p>
            <p><strong>Reason:</strong> ${appointment.reasonForVisit}</p>
          </div>

          <p>Please login to your dashboard to accept or reject this request.</p>

          <a href="${process.env.FRONTEND_URL}/doctor/appointments" class="button">View Dashboard</a>
        </div>
      </div>
    </body>
    </html>
  `;

  return await sendEmail({
    to: doctor.userDetails?.email,
    subject: 'New Appointment Request - Doctor Finder',
    html
  });
};

// Appointment cancellation email
exports.sendAppointmentCancellation = async (appointment, patient, doctor, reason) => {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #EF4444; color: white; padding: 20px; text-align: center; }
        .content { background: #f9f9f9; padding: 20px; margin-top: 20px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Appointment Cancelled ❌</h1>
        </div>
        <div class="content">
          <p>Dear ${patient.name},</p>
          <p>Your appointment with Dr. ${doctor.userDetails?.name} has been cancelled.</p>
          <p><strong>Reason:</strong> ${reason || 'Not specified'}</p>
          <p>You can book another appointment anytime from our platform.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return await sendEmail({
    to: patient.email,
    subject: 'Appointment Cancelled - Doctor Finder',
    html
  });
};

// Welcome email
exports.sendWelcomeEmail = async (user) => {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #4F46E5; color: white; padding: 20px; text-align: center; }
        .content { background: #f9f9f9; padding: 20px; margin-top: 20px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Welcome to Doctor Finder! 🎉</h1>
        </div>
        <div class="content">
          <p>Dear ${user.name},</p>
          <p>Thank you for registering with Doctor Finder Platform.</p>
          <p>You can now search for doctors, book appointments, and manage your healthcare needs all in one place.</p>
          <a href="${process.env.FRONTEND_URL}" style="display: inline-block; padding: 10px 20px; background: #4F46E5; color: white; text-decoration: none; border-radius: 5px; margin-top: 15px;">Get Started</a>
        </div>
      </div>
    </body>
    </html>
  `;

  return await sendEmail({
    to: user.email,
    subject: 'Welcome to Doctor Finder Platform',
    html
  });
};

module.exports = { sendEmail };