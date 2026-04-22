require('dotenv').config();
const express = require('express');
const cors = require('cors');
const https = require('https');

const app = express();
app.use(cors());
app.use(express.json());

// Fast2SMS API Key - .env file mein daalo: FAST2SMS_API_KEY=your_key
const FAST2SMS_API_KEY = process.env.FAST2SMS_API_KEY;

// OTP store (memory - server restart pe clear ho jayega)
const otpStore = {};

// OTP generate karo
function generateOtp() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

// Fast2SMS se OTP bhejo
function sendSms(phone, otp) {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify({
      route: 'otp',
      variables_values: otp,
      numbers: phone,
    });

    const options = {
      hostname: 'www.fast2sms.com',
      path: '/dev/bulkV2',
      method: 'POST',
      headers: {
        authorization: FAST2SMS_API_KEY,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData),
      },
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          if (parsed.return === true) {
            resolve(parsed);
          } else {
            reject(new Error(parsed.message || 'SMS send failed'));
          }
        } catch (e) {
          reject(new Error('Invalid response from Fast2SMS'));
        }
      });
    });

    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

// POST /send-otp
app.post('/send-otp', async (req, res) => {
  const { phone } = req.body;

  if (!phone || !/^\d{10}$/.test(phone)) {
    return res.status(400).json({ success: false, message: 'Valid 10 digit phone number daalein.' });
  }

  const otp = generateOtp();
  const expiresAt = Date.now() + 5 * 60 * 1000; // 5 minutes

  try {
    await sendSms(phone, otp);
    otpStore[phone] = { otp, expiresAt };
    console.log(`OTP sent to ${phone}`);
    return res.json({ success: true, message: 'OTP bhej diya gaya hai.' });
  } catch (err) {
    console.error('Fast2SMS error:', err.message);
    return res.status(500).json({ success: false, message: 'OTP bhejne mein error: ' + err.message });
  }
});

// POST /verify-otp
app.post('/verify-otp', (req, res) => {
  const { phone, otp } = req.body;

  if (!phone || !otp) {
    return res.status(400).json({ success: false, message: 'Phone aur OTP dono zaroori hain.' });
  }

  const record = otpStore[phone];

  if (!record) {
    return res.status(400).json({ success: false, message: 'Pehle OTP bhejein.' });
  }

  if (Date.now() > record.expiresAt) {
    delete otpStore[phone];
    return res.status(400).json({ success: false, message: 'OTP expire ho gaya. Dobara bhejein.' });
  }

  if (record.otp !== String(otp)) {
    return res.status(400).json({ success: false, message: 'OTP galat hai.' });
  }

  delete otpStore[phone];
  return res.json({ success: true, message: 'OTP verified!' });
});

const PORT = 3001;
app.listen(PORT, () => {
  console.log(`OTP server running at http://localhost:${PORT}`);
});
