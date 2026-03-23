const fs = require('fs');
const csv = require('csv-parser');
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const userModel = require('./schemas/users');
const roleModel = require('./schemas/roles');
const { sendMail } = require('./utils/sendMailHandler');

// Generate random 16-character password
function generateRandomPassword(length = 16) {
    const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
    let password = '';
    for (let i = 0; i < length; i++) {
        password += characters.charAt(Math.floor(Math.random() * characters.length));
    }
    return password;
}

// Main import function
async function importUsers() {
    try {
        // Connect to MongoDB
        await mongoose.connect('mongodb://localhost:27017/NNPTUD-C2');
        console.log('Connected to MongoDB');

        // Get the "user" role
        let userRole = await roleModel.findOne({ name: 'user' });
        if (!userRole) {
            console.log('User role not found. Creating it...');
            userRole = new roleModel({
                name: 'user',
                description: 'Regular user role'
            });
            await userRole.save();
        }
        console.log('User role ID:', userRole._id);

        const users = [];
        const passwordRecords = [];

        // Read CSV file
        fs.createReadStream('./users-data.csv')
            .pipe(csv())
            .on('data', (row) => {
                users.push({
                    username: row.username,
                    email: row.email
                });
            })
            .on('end', async () => {
                console.log('CSV file successfully loaded');
                console.log(`Total users to import: ${users.length}`);

                // Process each user
                for (let i = 0; i < users.length; i++) {
                    try {
                        const user = users[i];
                        const password = generateRandomPassword(16);

                        // Hash password
                        const hashedPassword = await bcrypt.hash(password, 10);

                        // Create user
                        const newUser = new userModel({
                            username: user.username,
                            email: user.email,
                            password: hashedPassword,
                            role: userRole._id,
                            fullName: user.username,
                            status: false,
                            avatarUrl: 'https://i.sstatic.net/l60Hf.png',
                            loginCount: 0
                        });

                        await newUser.save();

                        // Send email with password
                        const emailContent = `
Welcome to our system!

Username: ${user.username}
Email: ${user.email}
Password: ${password}

Please keep your password safe and change it after first login.
                        `;

                        try {
                            await sendMail(user.email, `Your account has been created. Password: ${password}`);
                            console.log(`✓ User ${user.username} created and email sent`);
                        } catch (error) {
                            console.log(`✓ User ${user.username} created (email sending skipped)`, error.message);
                        }

                        // Store password record for reference
                        passwordRecords.push({
                            username: user.username,
                            email: user.email,
                            password: password,
                            createdAt: new Date()
                        });

                    } catch (error) {
                        if (error.code === 11000) {
                            // Duplicate key error
                            const field = Object.keys(error.keyPattern)[0];
                            console.log(`✗ User ${users[i].username} - ${field} already exists`);
                        } else {
                            console.log(`✗ Error creating user ${users[i].username}:`, error.message);
                        }
                    }
                }

                // Save password records to a file for backup
                fs.writeFileSync(
                    './password-records.json',
                    JSON.stringify(passwordRecords, null, 2)
                );
                console.log('\nPassword records saved to password-records.json');

                // Disconnect from MongoDB
                await mongoose.disconnect();
                console.log('Import completed!');
                process.exit(0);
            })
            .on('error', (error) => {
                console.error('Error reading CSV file:', error);
                process.exit(1);
            });

    } catch (error) {
        console.error('Error:', error);
        await mongoose.disconnect();
        process.exit(1);
    }
}

// Start import
importUsers();
