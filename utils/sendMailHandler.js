let nodemailer = require('nodemailer')
const transporter = nodemailer.createTransport({
    host: "sandbox.smtp.mailtrap.io",
    port: 2525,
    secure: false, // Use true for port 465, false for port 587
    auth: {
        user: "64d328652edf92",
        pass: "0a38d1b8f1f0a5",
    },
});

// Test connection
transporter.verify((error, success) => {
    if (error) {
        console.log('Email service error:', error);
    } else {
        console.log('Email service ready');
    }
});

module.exports = {
    sendMail: async function (to, message) {
        await transporter.sendMail({
            from: '"Admin System" <admin@nnptud.com>',
            to: to,
            subject: "Your Account Credentials",
            text: message,
            html: `
<html>
    <head>
        <style>
            body { font-family: Arial, sans-serif; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9; }
            .header { background-color: #007bff; color: white; padding: 20px; text-align: center; }
            .content { background-color: white; padding: 20px; margin-top: 10px; }
            .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h2>Welcome to Our System</h2>
            </div>
            <div class="content">
                <p>Your account has been successfully created!</p>
                <p>${message.replace(/\n/g, '<br>')}</p>
                <p style="margin-top: 20px; color: #d9534f;">
                    <strong>⚠️ Important:</strong> Please change your password after your first login.
                </p>
            </div>
            <div class="footer">
                <p>&copy; 2026 Admin System. All rights reserved.</p>
            </div>
        </div>
    </body>
</html>
            `,
        });
    }
}