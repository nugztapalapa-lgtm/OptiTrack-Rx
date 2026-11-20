/**
 * OptiTrack Rx — Google Apps Script Backend (Code.gs)
 *
 * Setup Summary:
 * 1. Open your Google Sheet ("Order Kacamata") -> Extensions -> Apps Script.
 * 2. Paste this entire file into Code.gs and save.
 * 3. Go to Project Settings (gear icon) -> Script Properties -> Add:
 *      - ADMIN_USER   (e.g. optician_admin)
 *      - ADMIN_PASS   (strong password or staff PIN)
 *      - TOKEN_SECRET (optional; auto-generated on first login if omitted)
 *      - SHEET_ID     (optional; only needed if NOT bound to a Google Sheet)
 * 4. Click Deploy -> New deployment -> Type: Web app
 *      - Execute as: Me
 *      - Who has access: Anyone
 * 5. Copy the Web App URL (/exec) into APPS_SCRIPT_URL in the front-end.
 */

const ORDERS_SHEET_NAME = 'Orders';
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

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
  const expectedUser = props.getProperty('ADMIN_USER');
  const expectedPass = props.getProperty('ADMIN_PASS');

  if (!expectedUser || !expectedPass) {
    return jsonResponse({
      ok: false,
      error: 'Server credentials (ADMIN_USER / ADMIN_PASS) are not configured in Script Properties.',
    });
  }

  const userMatch = constantTimeEquals(username, expectedUser);
  const passMatch = constantTimeEquals(password, expectedPass);

  if (!userMatch || !passMatch) {
    return jsonResponse({ ok: false, error: 'Invalid username or password/PIN.' });
  }

  const expiresAtMs = Date.now() + TOKEN_TTL_MS;
  const token = createSessionToken(username, expiresAtMs);

  return jsonResponse({
    ok: true,
    token: token,
    username: username,
    expiresAt: new Date(expiresAtMs).toISOString(),
  });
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
      String(order.orderId).trim(),
      String(order.orderDate || ''),
      String(order.orderVersion || '').trim(),
      String(order.status || 'Pending Lab'),
      String(order.customerName || '').trim(),
      String(order.dateOfBirth || '').trim(),
      String(order.phone || '').trim(),
      String(order.email || '').trim(),
      String(order.address || '').trim(),
      String(order.recipientName || '').trim(),
      String(order.recipientAddress || '').trim(),
      String(order.recipientPhone || '').trim(),
      String(order.senderName || '').trim(),
      String(order.senderAddress || '').trim(),
      String(order.senderPhone || '').trim(),
      String(order.invoiceNumber || '').trim(),
      String(order.receiptNumber || order.trackingNumber || '').trim(),
      String(order.courier || '').trim(),
      String(order.deliveryMethod || '').trim(),
      String(order.shippingDate || '').trim(),
      String(order.deliveryDate || '').trim(),
      brandName,
      String(order.frameSku || '').trim(),
      String(order.frameColorSize || '').trim(),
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
      String(order.lensType || '').trim(),
      String(order.lensIndex || '').trim(),
      coatings,
      salePrice,
      cogs,
      profitLoss,
      String(order.notes || '').trim(),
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

function getOrCreateOrdersSheet() {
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

function getTokenSecret() {
  const props = PropertiesService.getScriptProperties();
  let secret = props.getProperty('TOKEN_SECRET');
  if (!secret) {
    secret = Utilities.getUuid() + '-' + Utilities.getUuid();
    props.setProperty('TOKEN_SECRET', secret);
  }
  return secret;
}

function createSessionToken(username, expiresAtMs) {
  const claims = JSON.stringify({
    u: username,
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
    return { valid: true, username: claims.u };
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
