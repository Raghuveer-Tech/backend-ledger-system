require('dotenv').config();
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    type: 'OAuth2',
    user: process.env.EMAIL_USER,
    clientId: process.env.CLIENT_ID,
    clientSecret: process.env.CLIENT_SECRET,
    refreshToken: process.env.REFRESH_TOKEN,
  },
});

// Verify the connection configuration
transporter.verify((error, success) => {
  if (error) {
    console.error('Error connecting to email server:', error);
  } else {
    console.log('Email server is ready to send messages');
  }
});





// Function to send email
const sendEmail = async (to, subject, text, html) => {
  try {
    const info = await transporter.sendMail({
      from: `"Backend Ledger" <${process.env.EMAIL_USER}>`, // sender address
      to, // list of receivers
      subject, // Subject line
      text, // plain text body
      html, // html body
    });

    console.log('Message sent: %s', info.messageId);
    console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info));
  } catch (error) {
    console.error('Error sending email:', error);
  }
};


async function sendRegisterationEmail(userEmail, name){
    const subject = 'Welcome to Backend Ledger!';
    const text = `Hello ${name},\n\nThank you for registering at Backend Ledger. We're excited to have you on board!\n\nIf you have any queries, feel free to reach out to us at raghuveerkumawat.fy@gmail.com.\n\nBest regards,\nThe Backend Ledger Team`;
    const html = `
        <div style="background-color: #f4f6f9; padding: 40px 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
            <div style="background-color: #ffffff; max-width: 600px; margin: 0 auto; border: 1px solid #e1e4e8; padding: 40px; border-radius: 12px; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);">
                
                <!-- Header -->
                <div style="text-align: center; border-bottom: 2px solid #f0f2f5; padding-bottom: 20px; margin-bottom: 30px;">
                    <h2 style="color: #2c3e50; font-size: 24px; margin: 0;">Backend Ledger</h2>
                </div>

                <!-- Body Content -->
                <p style="font-size: 16px; color: #333333; margin-top: 0;">Hello <strong>${name}</strong>,</p>
                <p style="font-size: 15px; color: #555555; line-height: 1.6;">Thank you for registering with us. We are absolutely thrilled and excited to have you on board!</p>
                <p style="font-size: 15px; color: #555555; line-height: 1.6;">Manage your ledgers, track your accounts, and stay organized effortlessly with our platform.</p>
                <p style="font-size: 15px; color: #555555; line-height: 1.6;">If you have any queries, feel free to reach out to us at <a href="mailto:raghuveerkumawat.fy@gmail.com" style="color: #4A90E2; text-decoration: none;">raghuveerkumawat.fy@gmail.com</a>.</p>

                <!-- Footer -->
                <div style="border-top: 1px solid #f0f2f5; padding-top: 20px; margin-top: 30px;">
                    <p style="font-size: 14px; color: #777777; margin-bottom: 0;">Best regards,</p>
                    <p style="font-size: 14px; color: #4A90E2; font-weight: bold; margin-top: 5px;">The Backend Ledger Team</p>
                </div>

            </div>
        </div>
    `;

    await sendEmail(userEmail, subject, text, html);
}


async function sendTransactionEmail(userEmail, name, amount, toAccount) {
    const subject = 'Transaction Successful!';
    const text = `Hello ${name},\n\nYour transaction of $${amount} to account ${toAccount} was successful.\n\nBest regards,\nThe Backend Ledger Team`;
    const html = `<p>Hello ${name},</p><p>Your transaction of $${amount} to account ${toAccount} was successful.</p><p>Best regards,<br>The Backend Ledger Team</p>`;

    await sendEmail(userEmail, subject, text, html);
}

async function sendTransactionFailureEmail(userEmail, name, amount, toAccount) {
    const subject = 'Transaction Failed';
    const text = `Hello ${name},\n\nWe regret to inform you that your transaction of $${amount} to account ${toAccount} has failed. Please try again later.\n\nBest regards,\nThe Backend Ledger Team`;
    const html = `<p>Hello ${name},</p><p>We regret to inform you that your transaction of $${amount} to account ${toAccount} has failed. Please try again later.</p><p>Best regards,<br>The Backend Ledger Team</p>`;

    await sendEmail(userEmail, subject, text, html);
}
module.exports ={
    sendRegisterationEmail,
    sendTransactionEmail,
    sendTransactionFailureEmail
}
