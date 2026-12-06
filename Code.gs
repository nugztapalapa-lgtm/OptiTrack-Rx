/**
 * OptiTrack Rx — Google Apps Script Backend (Code.gs)
 *
 * Setup Summary:
 * 1. Open your Google Sheet ("Order Kacamata") -> Extensions -> Apps Script.
 * 2. Paste this entire file into Code.gs and save.
 * 3. Go to Project Settings (gear icon) -> Script Properties -> Add:
 *      - ADMIN_USER   (your administrator username, e.g. optician_admin)
 *      - ADMIN_PASS   (strong administrator password or PIN)
 *      - ADMIN_EMAIL  (optional; receives email alerts when new staff register)
 *      - TOKEN_SECRET (optional; auto-generated on first login if omitted)
 *      - SHEET_ID     (optional; only needed if NOT bound to a Google Sheet)
 * 4. Click Deploy -> New deployment -> Type: Web app
 *      - Execute as: Me
 *      - Who has access: Anyone
 * 5. Copy the Web App URL (/exec) into APPS_SCRIPT_URL in the front-end.
 *
 * Account Approval Flow:
 * - New staff accounts registered from the login page are saved to the "Users"
 *   sheet with Status = "Pending" and a salted iterated HMAC-SHA256 password hash.
 * - Pending accounts cannot sign in until you approve & activate them either:
 *     (a) in-app via the "Accounts" tab after signing in with ADMIN_USER, or
 *     (b) directly in the "Users" tab by changing Status from "Pending" to "Active".
 */

const ORDERS_SHEET_NAME = 'Orders';
const USERS_SHEET_NAME = 'Users';
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const PASSWORD_HASH_ITERATIONS = 1000;
const ALLOWED_ACCOUNT_STATUSES = ['Pending', 'Active', 'Disabled', 'Rejected'];

const ORDER_HEADERS = [
  'Logged Timestamp',
  'Order ID',
  'Order Date',
  'Order Version',
  'Order Status',
  'Client Name',
  'Date of Birth',
  'Phone / WhatsApp',
  'Email',
  'Client Address',
  'Recipient Name (Attn)',
  'Recipient Address (Attn)',
  'Recipient Phone (Attn)',
  'Sender Name',
  'Sender Address',
  'Sender Phone',
  'Invoice',
  'Receipt',
  'Courier / Carrier',
  'Delivery Service',
  'Shipping Date',
  'Delivery Date',
  'Frame Brand',
  'Frame Model / SKU',
  'Frame Color & Size',
  'OD SPH',
  'OD CYL',
  'OD AXIS',
  'OD ADD',
  'OS SPH',
  'OS CYL',
  'OS AXIS',
  'OS ADD',
  'PD Mode',
  'Single PD (mm)',
  'Right PD (mm)',
  'Left PD (mm)',
  'Lens Type',
  'Lens Index',
  'Coatings & Treatments',
  'Sale Price (IDR)',
  'Cost of Goods Purchased (IDR)',
  'Profit / Loss (IDR)',
  'Notes',
  'Logged By',
];

const USER_HEADERS = [
  'Registered At',
  'Full Name',
  'Username',
  'Email',
  'Role',
  'Status',
  'Password Salt',
  'Password Hash',
  'Reviewed By',
  'Reviewed At',
];

function doGet() {
  return jsonResponse({
    ok: true,
    service: 'OptiTrack Rx Google Sheets API',
    timestamp: new Date().toISOString(),
  });
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ ok: false, error: 'Missing request payload.' });
    }

    const payload = JSON.parse(e.postData.contents);
    const action = payload && payload.action;

    if (action === 'login') {
      return handleLogin(payload);
    }

    if (action === 'register') {
      return handleRegister(payload);
    }

    if (action === 'listUsers') {
      return handleListUsers(payload);
    }

    if (action === 'updateUserStatus') {
      return handleUpdateUserStatus(payload);
    }

    if (action === 'submitOrder') {
      return handleSubmitOrder(payload);
    }

    return jsonResponse({ ok: false, error: 'Unsupported action.' });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: err && err.message ? err.message : 'Unexpected server error.',
    });
  }
}

function handleLogin(payload) {
  const username = String(payload.username || '').trim();
  const password = String(payload.password || '');

  if (!username || !password) {
    return jsonResponse({ ok: false, error: 'Username and password/PIN are required.' });
  }

  const props = PropertiesService.getScriptProperties();
  const expectedAdminUser = props.getProperty('ADMIN_USER');
  const expectedAdminPass = props.getProperty('ADMIN_PASS');

  if (!expectedAdminUser || !expectedAdminPass) {
    return jsonResponse({
      ok: false,
      error: 'Administrator credentials (ADMIN_USER / ADMIN_PASS) are not configured in Script Properties.',
    });
  }

  // 1. Check primary Administrator account (stored in Script Properties)
  const adminUserMatch = constantTimeEquals(
    username.toLowerCase(),
    String(expectedAdminUser).trim().toLowerCase(),
  );
  if (adminUserMatch) {
    const adminPassMatch = constantTimeEquals(password, expectedAdminPass);
    if (!adminPassMatch) {
      return jsonResponse({ ok: false, error: 'Invalid username or password/PIN.' });
    }

    const expiresAtMs = Date.now() + TOKEN_TTL_MS;
    const token = createSessionToken(String(expectedAdminUser).trim(), 'admin', expiresAtMs);

    return jsonResponse({
      ok: true,
      token: token,
      username: String(expectedAdminUser).trim(),
      role: 'admin',
      expiresAt: new Date(expiresAtMs).toISOString(),
    });
  }

  // 2. Check registered Staff accounts in the "Users" sheet
  const userRecord = findUserByUsername(username);
  if (!userRecord) {
    return jsonResponse({ ok: false, error: 'Invalid username or password/PIN.' });
  }

  const expectedHash = hashPassword(password, userRecord.salt);
  if (!constantTimeEquals(expectedHash, userRecord.hash)) {
    return jsonResponse({ ok: false, error: 'Invalid username or password/PIN.' });
  }

  const normalizedStatus = normalizeAccountStatus(userRecord.status);
  if (normalizedStatus === 'Pending') {
    return jsonResponse({
      ok: false,
      code: 'PENDING_APPROVAL',
      error: 'Your account is pending administrator approval and activation.',
    });
  }

  if (normalizedStatus === 'Rejected') {
    return jsonResponse({
      ok: false,
      code: 'ACCOUNT_REJECTED',
      error: 'Your account registration was not approved. Please contact the administrator.',
    });
  }

  if (normalizedStatus !== 'Active') {
    return jsonResponse({
      ok: false,
      code: 'ACCOUNT_DISABLED',
      error: 'Your account is currently disabled. Please contact the administrator.',
    });
  }

  const expiresAtMs = Date.now() + TOKEN_TTL_MS;
  const token = createSessionToken(userRecord.username, 'staff', expiresAtMs);

  return jsonResponse({
    ok: true,
    token: token,
    username: userRecord.username,
    role: 'staff',
    expiresAt: new Date(expiresAtMs).toISOString(),
  });
}

function handleRegister(payload) {
  const fullName = String(payload.fullName || '').trim();
  const username = String(payload.username || '').trim();
  const email = String(payload.email || '').trim();
  const password = String(payload.password || '');

  if (!fullName || fullName.length < 2 || fullName.length > 80) {
    return jsonResponse({
      ok: false,
      error: 'Full name must be between 2 and 80 characters.',
    });
  }

  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{2,31}$/.test(username)) {
    return jsonResponse({
      ok: false,
      error: 'Username must be 3–32 characters, start with a letter or number, and use only letters, numbers, dots, underscores, or hyphens.',
    });
  }

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return jsonResponse({
      ok: false,
      error: 'Please enter a valid email address.',
    });
  }

  if (!password || password.length < 6 || password.length > 128) {
    return jsonResponse({
      ok: false,
      error: 'Password/PIN must be at least 6 characters long.',
    });
  }

  const props = PropertiesService.getScriptProperties();
  const adminUser = String(props.getProperty('ADMIN_USER') || '').trim();
  if (adminUser && adminUser.toLowerCase() === username.toLowerCase()) {
    return jsonResponse({
      ok: false,
      error: 'This username is already taken. Please choose another username.',
    });
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    const existing = findUserByUsername(username);
    if (existing) {
      return jsonResponse({
        ok: false,
        error: 'This username is already registered. Please choose another username.',
      });
    }

    const sheet = getOrCreateUsersSheet();
    const salt = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 16);
    const passwordHash = hashPassword(password, salt);
    const registeredAt = new Date();

    sheet.appendRow([
      registeredAt,
      sanitizeSheetText(fullName),
      username,
      sanitizeSheetText(email),
      'staff',
      'Pending',
      salt,
      passwordHash,
      '',
      '',
    ]);

    notifyAdminOfRegistration(fullName, username, email, registeredAt);

    return jsonResponse({
      ok: true,
      username: username,
      status: 'Pending',
      message: 'Registration submitted. Your account must be approved and activated by the administrator before you can sign in.',
    });
  } finally {
    lock.releaseLock();
  }
}

function handleListUsers(payload) {
  const tokenCheck = verifySessionToken(payload.token);
  if (!tokenCheck.valid) {
    return jsonResponse({
      ok: false,
      code: 'UNAUTHORIZED',
      error: tokenCheck.reason || 'Session expired or invalid. Please sign in again.',
    });
  }

  if (tokenCheck.role !== 'admin') {
    return jsonResponse({
      ok: false,
      code: 'FORBIDDEN',
      error: 'Administrator access is required to manage staff accounts.',
    });
  }

  const sheet = getOrCreateUsersSheet();
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) {
    return jsonResponse({ ok: true, users: [] });
  }

  const rows = sheet.getRange(2, 1, lastRow - 1, USER_HEADERS.length).getValues();
  const users = [];
  for (var i = 0; i < rows.length; i++) {
    const row = rows[i];
    const uname = String(row[2] || '').trim();
    if (!uname) continue;

    users.push({
      registeredAt: formatTimestampCell(row[0]),
      fullName: String(row[1] || '').trim(),
      username: uname,
      email: String(row[3] || '').trim(),
      role: String(row[4] || 'staff').trim().toLowerCase() === 'admin' ? 'admin' : 'staff',
      status: normalizeAccountStatus(row[5]),
      reviewedBy: String(row[8] || '').trim(),
      reviewedAt: formatTimestampCell(row[9]),
    });
  }

  // Sort Pending accounts first, then newest registrations first
  users.sort(function (a, b) {
    if (a.status === 'Pending' && b.status !== 'Pending') return -1;
    if (a.status !== 'Pending' && b.status === 'Pending') return 1;
    return String(b.registeredAt).localeCompare(String(a.registeredAt));
  });

  return jsonResponse({
    ok: true,
    users: users,
  });
}

function handleUpdateUserStatus(payload) {
  const tokenCheck = verifySessionToken(payload.token);
  if (!tokenCheck.valid) {
    return jsonResponse({
      ok: false,
      code: 'UNAUTHORIZED',
      error: tokenCheck.reason || 'Session expired or invalid. Please sign in again.',
    });
  }

  if (tokenCheck.role !== 'admin') {
    return jsonResponse({
      ok: false,
      code: 'FORBIDDEN',
      error: 'Administrator access is required to approve or change account status.',
    });
  }

  const targetUsername = String(payload.username || '').trim();
  const nextStatus = normalizeAccountStatus(payload.status);

  if (!targetUsername) {
    return jsonResponse({ ok: false, error: 'Target username is required.' });
  }

  if (ALLOWED_ACCOUNT_STATUSES.indexOf(nextStatus) === -1) {
    return jsonResponse({ ok: false, error: 'Invalid account status.' });
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    const userRecord = findUserByUsername(targetUsername);
    if (!userRecord) {
      return jsonResponse({ ok: false, error: 'Staff account not found.' });
    }

    const sheet = getOrCreateUsersSheet();
    const reviewedAt = new Date();
    const reviewedBy = tokenCheck.username || 'admin';

    sheet.getRange(userRecord.rowNumber, 6).setValue(nextStatus);
    sheet.getRange(userRecord.rowNumber, 9).setValue(reviewedBy);
    sheet.getRange(userRecord.rowNumber, 10).setValue(reviewedAt);

    return jsonResponse({
      ok: true,
      user: {
        registeredAt: userRecord.registeredAt,
        fullName: userRecord.fullName,
        username: userRecord.username,
        email: userRecord.email,
        role: userRecord.role,
        status: nextStatus,
        reviewedBy: reviewedBy,
        reviewedAt: reviewedAt.toISOString(),
      },
    });
  } finally {
    lock.releaseLock();
  }
}

function handleSubmitOrder(payload) {
  const tokenCheck = verifySessionToken(payload.token);
  if (!tokenCheck.valid) {
    return jsonResponse({
      ok: false,
      code: 'UNAUTHORIZED',
      error: tokenCheck.reason || 'Session expired or invalid. Please sign in again.',
    });
  }

  // Re-verify active status for registered staff accounts so disabled users are blocked immediately
  if (tokenCheck.role !== 'admin') {
    const staffRecord = findUserByUsername(tokenCheck.username);
    if (!staffRecord || normalizeAccountStatus(staffRecord.status) !== 'Active') {
      return jsonResponse({
        ok: false,
        code: 'UNAUTHORIZED',
        error: 'Your account is no longer active. Please contact the administrator.',
      });
    }
  }

  const order = payload.order;
  if (!order || !order.orderId || !order.customerName || !order.phone || !order.frameSku) {
    return jsonResponse({
      ok: false,
      error: 'Incomplete order payload. Required client and frame fields are missing.',
    });
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    const sheet = getOrCreateOrdersSheet();
    const salePrice = toNumber(order.salePrice);
    const cogs = toNumber(order.cogs);
    const profitLoss = roundTwo(salePrice - cogs);

    const brandName = String(order.brand || '').trim();
    const od = order.od || {};
    const os = order.os || {};
    const coatings = Array.isArray(order.coatings)
      ? order.coatings.join(', ')
      : String(order.coatings || '').trim();

    const timestamp = new Date();
    const rowValues = [
      timestamp,
      sanitizeSheetText(String(order.orderId).trim()),
      String(order.orderDate || ''),
      sanitizeSheetText(String(order.orderVersion || '').trim()),
      String(order.status || 'Pending Lab'),
      sanitizeSheetText(String(order.customerName || '').trim()),
      String(order.dateOfBirth || '').trim(),
      sanitizeSheetText(String(order.phone || '').trim()),
      sanitizeSheetText(String(order.email || '').trim()),
      sanitizeSheetText(String(order.address || '').trim()),
      sanitizeSheetText(String(order.recipientName || '').trim()),
      sanitizeSheetText(String(order.recipientAddress || '').trim()),
      sanitizeSheetText(String(order.recipientPhone || '').trim()),
      sanitizeSheetText(String(order.senderName || '').trim()),
      sanitizeSheetText(String(order.senderAddress || '').trim()),
      sanitizeSheetText(String(order.senderPhone || '').trim()),
      sanitizeSheetText(String(order.invoiceNumber || '').trim()),
      sanitizeSheetText(String(order.receiptNumber || order.trackingNumber || '').trim()),
      sanitizeSheetText(String(order.courier || '').trim()),
      sanitizeSheetText(String(order.deliveryMethod || '').trim()),
      String(order.shippingDate || '').trim(),
      String(order.deliveryDate || '').trim(),
      sanitizeSheetText(brandName),
      sanitizeSheetText(String(order.frameSku || '').trim()),
      sanitizeSheetText(String(order.frameColorSize || '').trim()),
      String(od.sph || '0.00'),
      String(od.cyl || '0.00'),
      od.axis !== undefined && od.axis !== null ? String(od.axis) : '',
      String(od.add || ''),
      String(os.sph || '0.00'),
      String(os.cyl || '0.00'),
      os.axis !== undefined && os.axis !== null ? String(os.axis) : '',
      String(os.add || ''),
      order.pdMode === 'dual' ? 'Dual PD' : 'Single PD',
      order.pdMode === 'single' ? String(order.singlePd || '') : '',
      order.pdMode === 'dual' ? String(order.dualPdRight || '') : '',
      order.pdMode === 'dual' ? String(order.dualPdLeft || '') : '',
      sanitizeSheetText(String(order.lensType || '').trim()),
      sanitizeSheetText(String(order.lensIndex || '').trim()),
      sanitizeSheetText(coatings),
      salePrice,
      cogs,
      profitLoss,
      sanitizeSheetText(String(order.notes || '').trim()),
      tokenCheck.username || 'staff',
    ];

    sheet.appendRow(rowValues);
    const rowNumber = sheet.getLastRow();

    const financialStartCol = ORDER_HEADERS.indexOf('Sale Price (IDR)') + 1;
    if (financialStartCol > 0) {
      sheet
        .getRange(rowNumber, financialStartCol, 1, 3)
        .setNumberFormat('"Rp"#,##0;-"Rp"#,##0;"Rp"0');
    }

    return jsonResponse({
      ok: true,
      orderId: String(order.orderId).trim(),
      rowNumber: rowNumber,
      timestamp: timestamp.toISOString(),
    });
  } finally {
    lock.releaseLock();
  }
}

function getSpreadsheet() {
  const props = PropertiesService.getScriptProperties();
  const sheetId = props.getProperty('SHEET_ID');
  const ss = sheetId
    ? SpreadsheetApp.openById(sheetId)
    : SpreadsheetApp.getActiveSpreadsheet();

  if (!ss) {
    throw new Error(
      'No active Spreadsheet found. Bind this script to a Google Sheet or set SHEET_ID in Script Properties.',
    );
  }
  return ss;
}

function getOrCreateOrdersSheet() {
  const ss = getSpreadsheet();
  let sheet = ss.getSheetByName(ORDERS_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(ORDERS_SHEET_NAME);
  }

  if (sheet.getLastRow() === 0) {
    const headerRange = sheet.getRange(1, 1, 1, ORDER_HEADERS.length);
    headerRange.setValues([ORDER_HEADERS]);
    headerRange
      .setFontWeight('bold')
      .setBackground('#0F172A')
      .setFontColor('#FFFFFF')
      .setHorizontalAlignment('left');
    sheet.setFrozenRows(1);
    sheet.setRowHeight(1, 32);
    for (var col = 1; col <= ORDER_HEADERS.length; col++) {
      sheet.autoResizeColumn(col);
    }
  }

  return sheet;
}

function getOrCreateUsersSheet() {
  const ss = getSpreadsheet();
  let sheet = ss.getSheetByName(USERS_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(USERS_SHEET_NAME);
  }

  if (sheet.getLastRow() === 0) {
    const headerRange = sheet.getRange(1, 1, 1, USER_HEADERS.length);
    headerRange.setValues([USER_HEADERS]);
    headerRange
      .setFontWeight('bold')
      .setBackground('#0F172A')
      .setFontColor('#FFFFFF')
      .setHorizontalAlignment('left');
    sheet.setFrozenRows(1);
    sheet.setRowHeight(1, 32);
    for (var col = 1; col <= USER_HEADERS.length; col++) {
      sheet.autoResizeColumn(col);
    }
  }

  return sheet;
}

function findUserByUsername(username) {
  const needle = String(username || '').trim().toLowerCase();
  if (!needle) return null;

  const ss = getSpreadsheet();
  const sheet = ss.getSheetByName(USERS_SHEET_NAME);
  if (!sheet) return null;

  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return null;

  const rows = sheet.getRange(2, 1, lastRow - 1, USER_HEADERS.length).getValues();
  for (var i = 0; i < rows.length; i++) {
    const row = rows[i];
    const rowUsername = String(row[2] || '').trim();
    if (rowUsername && rowUsername.toLowerCase() === needle) {
      return {
        rowNumber: i + 2,
        registeredAt: formatTimestampCell(row[0]),
        fullName: String(row[1] || '').trim(),
        username: rowUsername,
        email: String(row[3] || '').trim(),
        role: String(row[4] || 'staff').trim().toLowerCase() === 'admin' ? 'admin' : 'staff',
        status: String(row[5] || 'Pending').trim(),
        salt: String(row[6] || ''),
        hash: String(row[7] || ''),
        reviewedBy: String(row[8] || '').trim(),
        reviewedAt: formatTimestampCell(row[9]),
      };
    }
  }
  return null;
}

function notifyAdminOfRegistration(fullName, username, email, registeredAt) {
  try {
    const adminEmail = String(
      PropertiesService.getScriptProperties().getProperty('ADMIN_EMAIL') || '',
    ).trim();
    if (!adminEmail) return;

    const subject = 'OptiTrack Rx — New Staff Account Pending Approval (' + username + ')';
    const body = [
      'A new staff account has registered on the OptiTrack Rx portal and requires your approval before it can sign in.',
      '',
      'Full Name     : ' + fullName,
      'Username      : ' + username,
      'Email         : ' + (email || 'Not provided'),
      'Registered At : ' + registeredAt.toISOString(),
      '',
      'To approve and activate this account:',
      '1. Sign in to OptiTrack Rx with your Administrator credentials and open the "Accounts" tab, OR',
      '2. Open the "Users" tab in your Google Sheet and change Status from "Pending" to "Active".',
    ].join('\n');

    MailApp.sendEmail(adminEmail, subject, body);
  } catch (e) {
    // Do not block registration if email quota or MailApp permission is unavailable
  }
}

function normalizeAccountStatus(raw) {
  const val = String(raw || '').trim().toLowerCase();
  if (val === 'active' || val === 'approved') return 'Active';
  if (val === 'disabled' || val === 'suspended') return 'Disabled';
  if (val === 'rejected' || val === 'denied') return 'Rejected';
  return 'Pending';
}

function formatTimestampCell(value) {
  if (!value) return '';
  if (value instanceof Date && !isNaN(value.getTime())) {
    return value.toISOString();
  }
  return String(value);
}

function sanitizeSheetText(value) {
  const str = String(value || '');
  if (!str) return '';
  if (/^[=+\-@\t\r]/.test(str)) {
    return "'" + str;
  }
  return str;
}

function getTokenSecret() {
  const props = PropertiesService.getScriptProperties();
  let secret = props.getProperty('TOKEN_SECRET');
  if (!secret) {
    secret = Utilities.getUuid() + '-' + Utilities.getUuid();
    props.setProperty('TOKEN_SECRET', secret);
  }
  return secret;
}

function hashPassword(password, salt) {
  const pepper = getTokenSecret();
  const key = salt + ':' + pepper;
  let digest = signValue(password + ':' + salt, key);
  for (var i = 1; i < PASSWORD_HASH_ITERATIONS; i++) {
    digest = signValue(digest + ':' + salt + ':' + i, key);
  }
  return digest;
}

function createSessionToken(username, role, expiresAtMs) {
  const claims = JSON.stringify({
    u: username,
    r: role === 'admin' ? 'admin' : 'staff',
    exp: expiresAtMs,
    nonce: Utilities.getUuid().slice(0, 8),
  });
  const encodedClaims = Utilities.base64EncodeWebSafe(claims);
  const signature = signValue(encodedClaims, getTokenSecret());
  return encodedClaims + '.' + signature;
}

function verifySessionToken(token) {
  if (!token || typeof token !== 'string' || token.indexOf('.') === -1) {
    return { valid: false, reason: 'Missing or malformed session token.' };
  }

  const parts = token.split('.');
  if (parts.length !== 2) {
    return { valid: false, reason: 'Invalid session token format.' };
  }

  const encodedClaims = parts[0];
  const providedSig = parts[1];
  const expectedSig = signValue(encodedClaims, getTokenSecret());

  if (!constantTimeEquals(providedSig, expectedSig)) {
    return { valid: false, reason: 'Session token signature mismatch.' };
  }

  try {
    const decodedBytes = Utilities.base64DecodeWebSafe(encodedClaims);
    const claimsJson = Utilities.newBlob(decodedBytes).getDataAsString('UTF-8');
    const claims = JSON.parse(claimsJson);
    if (!claims.exp || Date.now() > claims.exp) {
      return { valid: false, reason: 'Session expired. Please sign in again.' };
    }
    return {
      valid: true,
      username: claims.u,
      role: claims.r === 'admin' ? 'admin' : 'staff',
    };
  } catch (e) {
    return { valid: false, reason: 'Unable to parse session token.' };
  }
}

function signValue(value, secret) {
  const rawSig = Utilities.computeHmacSha256Signature(value, secret);
  return rawSig
    .map(function (b) {
      const hex = (b & 0xff).toString(16);
      return hex.length === 1 ? '0' + hex : hex;
    })
    .join('');
}

function constantTimeEquals(a, b) {
  const strA = String(a || '');
  const strB = String(b || '');
  const maxLen = Math.max(strA.length, strB.length);
  let diff = strA.length ^ strB.length;
  for (var i = 0; i < maxLen; i++) {
    const charA = i < strA.length ? strA.charCodeAt(i) : 0;
    const charB = i < strB.length ? strB.charCodeAt(i) : 0;
    diff |= charA ^ charB;
  }
  return diff === 0;
}

function toNumber(val) {
  const n = parseFloat(val);
  return isNaN(n) ? 0 : roundTwo(n);
}

function roundTwo(n) {
  return Math.round(n * 100) / 100;
}

function jsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(
    ContentService.MimeType.JSON,
  );
}
