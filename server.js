require('dotenv').config();
const express = require('express');
const TelegramBot = require('node-telegram-bot-api');
const bodyParser = require('body-parser');
const cron = require('node-cron');
const mysql = require('mysql2');
const moment = require('moment-timezone');

const app = express();
const port = process.env.PORT || 3000;

app.use(bodyParser.json());

// Database connection
const db = mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'attendance_bot'
});

db.connect((err) => {
  if (err) {
    console.error('Database connection failed: ' + err.stack);
    return;
  }
  console.log('Connected to database.');
});

// Initialize Telegram Bot
const bot = new TelegramBot(process.env.BOT_TOKEN, { polling: true });

// Store user sessions
const userSessions = {};

// ===== COMMAND HANDLERS =====

// Start command with menu
bot.onText(/\/start/, (msg) => {
  const chatId = msg.chat.id;
  const menuOptions = {
    reply_markup: {
      keyboard: [
        ['✅ Check-in', '❌ Check-out'],
        ['📅 Request Leave', '👤 My Profile'],
        ['📊 My Attendance', '📋 My Requests'],
        ['❓ Help']
      ],
      resize_keyboard: true,
      one_time_keyboard: false
    }
  };
  
  const welcomeMessage = `Welcome to Anchor Ethiopia Organization! 🌍

*Vision:*
We envision an Ethiopia of hope, inclusion, and social justice, where poverty has been overcome, peace and social cohesion are anchored, and the nation thrives with dignity and security.

*Mission:*
Our mission is to contribute to poverty eradication, peace-building, and social justice through humanitarian aid and integrated development programs, primarily targeting children, youth, women, and minority and marginalized groups.

*Values:*
• Stewardship
• Impartiality
• Human Dignity
• Lasting Impact
• Teamwork
• Tolerance
• Value-based Leadership

Use the menu below to interact with the attendance system.`;

  bot.sendMessage(chatId, welcomeMessage, { 
    parse_mode: 'Markdown',
    reply_markup: menuOptions.reply_markup 
  });
});

// Register command
bot.onText(/\/register/, (msg) => {
  const chatId = msg.chat.id;
  userSessions[chatId] = { action: 'register' };
  
  bot.sendMessage(chatId, 'To register, please provide your information in this format:\n\n<code>UniqueID Full Name Role</code>\n\nExample: <code>EMP001 John Doe employee</code>\n\nRoles can be: employee, volunteer, or admin', {
    parse_mode: 'HTML'
  });
});

// Handle registration data
bot.on('message', (msg) => {
  const chatId = msg.chat.id;
  const text = msg.text;
  
  if (userSessions[chatId] && userSessions[chatId].action === 'register') {
    if (text.startsWith('/')) {
      delete userSessions[chatId];
      return;
    }
    
    const params = text.split(' ');
    if (params.length < 3) {
      return bot.sendMessage(chatId, 'Invalid format. Please use: UniqueID Full Name Role\nExample: EMP001 John Doe employee');
    }
    
    const uniqueId = params[0];
    const name = params.slice(1, -1).join(' ');
    const role = params[params.length - 1].toLowerCase();
    
    if (!['employee', 'volunteer', 'admin'].includes(role)) {
      return bot.sendMessage(chatId, 'Invalid role. Please use: employee, volunteer, or admin');
    }
    
    // Check if user already exists
    db.query('SELECT * FROM users WHERE telegram_id = ?', [chatId], (err, results) => {
      if (err) {
        console.error(err);
        return bot.sendMessage(chatId, 'Database error. Please try again later.');
      }
      
      if (results.length > 0) {
        return bot.sendMessage(chatId, 'You are already registered!');
      }
      
      // Check if unique ID is already taken
      db.query('SELECT * FROM users WHERE unique_id = ?', [uniqueId], (err, idResults) => {
        if (err) {
          console.error(err);
          return bot.sendMessage(chatId, 'Database error. Please try again later.');
        }
        
        if (idResults.length > 0) {
          return bot.sendMessage(chatId, 'This ID is already taken. Please use a different one.');
        }
        
        // Save user to database
        db.query(
          'INSERT INTO users (telegram_id, name, unique_id, role) VALUES (?, ?, ?, ?)',
          [chatId, name, uniqueId, role],
          (err) => {
            if (err) {
              console.error(err);
              return bot.sendMessage(chatId, 'Registration failed. Please try again.');
            }
            
            bot.sendMessage(chatId, `✅ Registration successful!\n\nName: ${name}\nID: ${uniqueId}\nRole: ${role}\n\nYou can now use the attendance system.`);
            delete userSessions[chatId];
          }
        );
      });
    });
  }
});

// Profile command
bot.onText(/\/profile/, (msg) => {
  const chatId = msg.chat.id;
  
  db.query('SELECT * FROM users WHERE telegram_id = ?', [chatId], (err, results) => {
    if (err) {
      console.error(err);
      return bot.sendMessage(chatId, 'Database error. Please try again later.');
    }
    
    if (results.length === 0) {
      return bot.sendMessage(chatId, 'You are not registered yet. Please use /register to create an account.');
    }
    
    const user = results[0];
    const profileMessage = `👤 *Your Profile:*\n\nName: ${user.name}\nID: ${user.unique_id}\nRole: ${user.role}\nStatus: Active\n\nRegistered: ${moment(user.created_at).format('MMMM Do YYYY')}`;
    
    bot.sendMessage(chatId, profileMessage, { parse_mode: 'Markdown' });
  });
});

// Help command
bot.onText(/\/help/, (msg) => {
  const chatId = msg.chat.id;
  const helpText = `🤖 *Available Commands:*\n
/start - Show main menu
/register - Register new user
/profile - View your profile
/attendance - Check your attendance
/requestabsence - Request leave
/help - Show this help message

📋 *Menu Options:*
✅ Check-in - Record your arrival
❌ Check-out - Record your departure
📅 Request Leave - Request time off
👤 My Profile - View your details
📊 My Attendance - View attendance records
📋 My Requests - View your leave requests

*Need assistance?*
Contact the admin team for any issues with the attendance system.`;
  
  bot.sendMessage(chatId, helpText, { parse_mode: 'Markdown' });
});

// Attendance command
bot.onText(/\/attendance/, (msg) => {
  const chatId = msg.chat.id;
  
  db.query('SELECT id FROM users WHERE telegram_id = ?', [chatId], (err, results) => {
    if (err) {
      console.error(err);
      return bot.sendMessage(chatId, 'Database error. Please try again later.');
    }
    
    if (results.length === 0) {
      return bot.sendMessage(chatId, 'You are not registered yet. Please use /register to create an account.');
    }
    
    const userId = results[0].id;
    const currentMonth = moment().format('YYYY-MM');
    
    db.query(
      `SELECT * FROM attendance 
       WHERE user_id = ? AND DATE_FORMAT(date, '%Y-%m') = ? 
       ORDER BY date DESC`,
      [userId, currentMonth],
      (err, attendanceResults) => {
        if (err) {
          console.error(err);
          return bot.sendMessage(chatId, 'Database error. Please try again later.');
        }
        
        let presentDays = 0;
        let absentDays = 0;
        let leaveDays = 0;
        
        attendanceResults.forEach(record => {
          if (record.status === 'present') presentDays++;
          else if (record.status === 'absent') absentDays++;
          else if (record.status === 'leave') leaveDays++;
        });
        
        const totalDays = moment().daysInMonth();
        const attendanceRate = Math.round((presentDays / totalDays) * 100);
        
        const attendanceData = `📊 *Your Attendance This Month:*\n
✅ Present: ${presentDays} days
❌ Absent: ${absentDays} days
📅 Leave: ${leaveDays} days
📈 Attendance Rate: ${attendanceRate}%`;
        
        bot.sendMessage(chatId, attendanceData, { parse_mode: 'Markdown' });
      }
    );
  });
});

// Request absence command
bot.onText(/\/requestabsence/, (msg) => {
  const chatId = msg.chat.id;
  userSessions[chatId] = { action: 'request_absence' };
  
  bot.sendMessage(chatId, 'Please provide the reason for your absence request:');
});

// Handle absence requests
bot.on('message', (msg) => {
  const chatId = msg.chat.id;
  const text = msg.text;
  
  if (userSessions[chatId] && userSessions[chatId].action === 'request_absence') {
    if (text.startsWith('/')) {
      delete userSessions[chatId];
      return;
    }
    
    db.query('SELECT id FROM users WHERE telegram_id = ?', [chatId], (err, results) => {
      if (err) {
        console.error(err);
        return bot.sendMessage(chatId, 'Database error. Please try again later.');
      }
      
      if (results.length === 0) {
        delete userSessions[chatId];
        return bot.sendMessage(chatId, 'You are not registered yet. Please use /register to create an account.');
      }
      
      const userId = results[0].id;
      const today = moment().format('YYYY-MM-DD');
      
      db.query(
        'INSERT INTO absence_requests (user_id, start_date, end_date, reason) VALUES (?, ?, ?, ?)',
        [userId, today, today, text],
        (err) => {
          if (err) {
            console.error(err);
            return bot.sendMessage(chatId, 'Failed to submit your request. Please try again.');
          }
          
          bot.sendMessage(chatId, `📅 Leave request submitted!\n\nReason: ${text}\nStatus: ⏳ Pending approval\n\nAdmin will review your request shortly.`);
          delete userSessions[chatId];
        }
      );
    });
  }
});

// ===== BUTTON HANDLERS =====

// Check-in button
bot.on('message', (msg) => {
  const chatId = msg.chat.id;
  const text = msg.text;
  
  if (text === '✅ Check-in') {
    db.query('SELECT id FROM users WHERE telegram_id = ?', [chatId], (err, results) => {
      if (err) {
        console.error(err);
        return bot.sendMessage(chatId, 'Database error. Please try again later.');
      }
      
      if (results.length === 0) {
        return bot.sendMessage(chatId, 'You are not registered yet. Please use /register to create an account.');
      }
      
      const userId = results[0].id;
      const today = moment().format('YYYY-MM-DD');
      const now = moment().format('YYYY-MM-DD HH:mm:ss');
      
      // Check if already checked in today
      db.query(
        'SELECT * FROM attendance WHERE user_id = ? AND date = ?',
        [userId, today],
        (err, attendanceResults) => {
          if (err) {
            console.error(err);
            return bot.sendMessage(chatId, 'Database error. Please try again later.');
          }
          
          if (attendanceResults.length > 0 && attendanceResults[0].check_in_time) {
            return bot.sendMessage(chatId, 'You have already checked in today.');
          }
          
          if (attendanceResults.length === 0) {
            // Create new attendance record
            db.query(
              'INSERT INTO attendance (user_id, date, check_in_time, status) VALUES (?, ?, ?, ?)',
              [userId, today, now, 'present'],
              (err) => {
                if (err) {
                  console.error(err);
                  return bot.sendMessage(chatId, 'Check-in failed. Please try again.');
                }
                
                bot.sendMessage(chatId, `✅ Checked in at: ${moment(now).format('h:mm A')}`);
              }
            );
          } else {
            // Update existing record
            db.query(
              'UPDATE attendance SET check_in_time = ?, status = ? WHERE user_id = ? AND date = ?',
              [now, 'present', userId, today],
              (err) => {
                if (err) {
                  console.error(err);
                  return bot.sendMessage(chatId, 'Check-in failed. Please try again.');
                }
                
                bot.sendMessage(chatId, `✅ Checked in at: ${moment(now).format('h:mm A')}`);
              }
            );
          }
        }
      );
    });
  }
});

// Check-out button
bot.on('message', (msg) => {
  const chatId = msg.chat.id;
  const text = msg.text;
  
  if (text === '❌ Check-out') {
    db.query('SELECT id FROM users WHERE telegram_id = ?', [chatId], (err, results) => {
      if (err) {
        console.error(err);
        return bot.sendMessage(chatId, 'Database error. Please try again later.');
      }
      
      if (results.length === 0) {
        return bot.sendMessage(chatId, 'You are not registered yet. Please use /register to create an account.');
      }
      
      const userId = results[0].id;
      const today = moment().format('YYYY-MM-DD');
      const now = moment().format('YYYY-MM-DD HH:mm:ss');
      
      // Check if already checked out today
      db.query(
        'SELECT * FROM attendance WHERE user_id = ? AND date = ?',
        [userId, today],
        (err, attendanceResults) => {
          if (err) {
            console.error(err);
            return bot.sendMessage(chatId, 'Database error. Please try again later.');
          }
          
          if (attendanceResults.length === 0 || !attendanceResults[0].check_in_time) {
            return bot.sendMessage(chatId, 'You need to check in first before checking out.');
          }
          
          if (attendanceResults[0].check_out_time) {
            return bot.sendMessage(chatId, 'You have already checked out today.');
          }
          
          // Update record with check-out time
          db.query(
            'UPDATE attendance SET check_out_time = ? WHERE user_id = ? AND date = ?',
            [now, userId, today],
            (err) => {
              if (err) {
                console.error(err);
                return bot.sendMessage(chatId, 'Check-out failed. Please try again.');
              }
              
              bot.sendMessage(chatId, `❌ Checked out at: ${moment(now).format('h:mm A')}`);
            }
          );
        }
      );
    });
  }
});

// Request Leave button
bot.on('message', (msg) => {
  const chatId = msg.chat.id;
  const text = msg.text;
  
  if (text === '📅 Request Leave') {
    bot.sendMessage(chatId, 'To request leave, use the command: /requestabsence\n\nThen provide your reason when prompted.');
  }
});

// My Profile button
bot.on('message', (msg) => {
  const chatId = msg.chat.id;
  const text = msg.text;
  
  if (text === '👤 My Profile') {
    // Reuse the profile command logic
    db.query('SELECT * FROM users WHERE telegram_id = ?', [chatId], (err, results) => {
      if (err) {
        console.error(err);
        return bot.sendMessage(chatId, 'Database error. Please try again later.');
      }
      
      if (results.length === 0) {
        return bot.sendMessage(chatId, 'You are not registered yet. Please use /register to create an account.');
      }
      
      const user = results[0];
      const profileMessage = `👤 *Your Profile:*\n\nName: ${user.name}\nID: ${user.unique_id}\nRole: ${user.role}\nStatus: Active\n\nRegistered: ${moment(user.created_at).format('MMMM Do YYYY')}`;
      
      bot.sendMessage(chatId, profileMessage, { parse_mode: 'Markdown' });
    });
  }
});

// My Attendance button
bot.on('message', (msg) => {
  const chatId = msg.chat.id;
  const text = msg.text;
  
  if (text === '📊 My Attendance') {
    // Reuse the attendance command logic
    db.query('SELECT id FROM users WHERE telegram_id = ?', [chatId], (err, results) => {
      if (err) {
        console.error(err);
        return bot.sendMessage(chatId, 'Database error. Please try again later.');
      }
      
      if (results.length === 0) {
        return bot.sendMessage(chatId, 'You are not registered yet. Please use /register to create an account.');
      }
      
      const userId = results[0].id;
      const currentMonth = moment().format('YYYY-MM');
      
      db.query(
        `SELECT * FROM attendance 
         WHERE user_id = ? AND DATE_FORMAT(date, '%Y-%m') = ? 
         ORDER BY date DESC`,
        [userId, currentMonth],
        (err, attendanceResults) => {
          if (err) {
            console.error(err);
            return bot.sendMessage(chatId, 'Database error. Please try again later.');
          }
          
          let presentDays = 0;
          let absentDays = 0;
          let leaveDays = 0;
          
          attendanceResults.forEach(record => {
            if (record.status === 'present') presentDays++;
            else if (record.status === 'absent') absentDays++;
            else if (record.status === 'leave') leaveDays++;
          });
          
          const totalDays = moment().daysInMonth();
          const attendanceRate = Math.round((presentDays / totalDays) * 100);
          
          const attendanceData = `📊 *Your Attendance This Month:*\n
✅ Present: ${presentDays} days
❌ Absent: ${absentDays} days
📅 Leave: ${leaveDays} days
📈 Attendance Rate: ${attendanceRate}%`;
          
          bot.sendMessage(chatId, attendanceData, { parse_mode: 'Markdown' });
        }
      );
    });
  }
});

// My Requests button
bot.on('message', (msg) => {
  const chatId = msg.chat.id;
  const text = msg.text;
  
  if (text === '📋 My Requests') {
    db.query('SELECT id FROM users WHERE telegram_id = ?', [chatId], (err, results) => {
      if (err) {
        console.error(err);
        return bot.sendMessage(chatId, 'Database error. Please try again later.');
      }
      
      if (results.length === 0) {
        return bot.sendMessage(chatId, 'You are not registered yet. Please use /register to create an account.');
      }
      
      const userId = results[0].id;
      
      db.query(
        'SELECT * FROM absence_requests WHERE user_id = ? ORDER BY created_at DESC LIMIT 5',
        [userId],
        (err, requestResults) => {
          if (err) {
            console.error(err);
            return bot.sendMessage(chatId, 'Database error. Please try again later.');
          }
          
          if (requestResults.length === 0) {
            return bot.sendMessage(chatId, 'You have no leave requests yet.');
          }
          
          let requestsMessage = '📋 *Your Leave Requests:*\n\n';
          
          requestResults.forEach((request, index) => {
            const statusIcon = request.status === 'approved' ? '✅' : 
                              request.status === 'rejected' ? '❌' : '⏳';
            
            requestsMessage += `${index + 1}. ${moment(request.start_date).format('MMM D')} - ${moment(request.end_date).format('MMM D')}: ${request.reason} ${statusIcon} ${request.status}\n\n`;
          });
          
          bot.sendMessage(chatId, requestsMessage, { parse_mode: 'Markdown' });
        }
      );
    });
  }
});

// Help button
bot.on('message', (msg) => {
  const chatId = msg.chat.id;
  const text = msg.text;
  
  if (text === '❓ Help') {
    const helpText = `Need assistance? Here's what I can do:\n
• Track your attendance with check-in/out
• Manage leave requests
• View your attendance history
• Update your profile information

Use the buttons below or type commands directly.

*Commands:*
/start - Show main menu
/register - Register new user
/profile - View your profile
/attendance - Check your attendance
/requestabsence - Request leave
/help - Show this help message`;
    
    bot.sendMessage(chatId, helpText, { parse_mode: 'Markdown' });
  }
});

// ===== WEB SERVER SETUP =====

app.get('/', (req, res) => {
  res.send('Telegram Attendance Bot is running!');
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});