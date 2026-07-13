const tls = require('tls');
const net = require('net');

const TO_EMAIL = process.env.APPLICATION_TO_EMAIL || '5113366@qq.com';
const MAX_BODY_BYTES = 6 * 1024 * 1024;
const MAX_FILE_BYTES = 4 * 1024 * 1024;

class PublicError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
    this.publicMessage = message;
  }
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { message: '请使用 POST 提交简历。' });
  }

  try {
    const contentType = req.headers['content-type'] || '';
    const boundary = getBoundary(contentType);
    if (!boundary) throw new PublicError('请使用表单方式提交简历。');

    const body = await readBody(req, MAX_BODY_BYTES);
    const { fields, files } = parseMultipart(body, boundary);
    const application = normalizeApplication(fields, files);
    const email = buildEmail(application);

    if (process.env.RESEND_API_KEY) {
      await sendWithResend(email);
    } else if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
      await sendWithSmtp(email);
    } else {
      return sendJson(res, 503, {
        message: '投递接口已接入，邮件服务还未配置。请先在 Vercel 设置发信环境变量。'
      });
    }

    return sendJson(res, 200, { message: '简历已投递，我们会尽快查看。' });
  } catch (error) {
    console.error('[career-application]', error);
    const status = error.status || 500;
    return sendJson(res, status, {
      message: error.publicMessage || '投递暂未成功，请稍后再试。'
    });
  }
};

module.exports.config = {
  api: {
    bodyParser: false
  }
};

function getBoundary(contentType) {
  const match = contentType.match(/boundary=(?:"([^"]+)"|([^;]+))/i);
  return match?.[1] || match?.[2] || '';
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;

    req.on('data', chunk => {
      size += chunk.length;
      if (size > limit) {
        reject(new PublicError('提交内容过大，请压缩简历后再试。', 413));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function parseMultipart(body, boundary) {
  const boundaryBuffer = Buffer.from(`--${boundary}`);
  const fields = {};
  const files = {};
  let cursor = body.indexOf(boundaryBuffer);

  while (cursor !== -1) {
    const next = body.indexOf(boundaryBuffer, cursor + boundaryBuffer.length);
    if (next === -1) break;

    let part = body.slice(cursor + boundaryBuffer.length, next);
    cursor = next;

    if (part.slice(0, 2).toString() === '--') break;
    if (part[0] === 13 && part[1] === 10) part = part.slice(2);
    if (part.slice(-2).toString() === '\r\n') part = part.slice(0, -2);

    const headerEnd = part.indexOf(Buffer.from('\r\n\r\n'));
    if (headerEnd < 0) continue;

    const rawHeaders = part.slice(0, headerEnd).toString('utf8');
    const content = part.slice(headerEnd + 4);
    const headers = parseHeaders(rawHeaders);
    const disposition = headers['content-disposition'] || '';
    const name = getDispositionValue(disposition, 'name');
    const filename = getDispositionValue(disposition, 'filename');
    if (!name) continue;

    if (filename) {
      files[name] = {
        filename: sanitizeFilename(filename),
        contentType: headers['content-type'] || 'application/octet-stream',
        content
      };
    } else {
      fields[name] = content.toString('utf8').trim();
    }
  }

  return { fields, files };
}

function parseHeaders(rawHeaders) {
  return rawHeaders.split('\r\n').reduce((headers, line) => {
    const index = line.indexOf(':');
    if (index > -1) {
      headers[line.slice(0, index).trim().toLowerCase()] = line.slice(index + 1).trim();
    }
    return headers;
  }, {});
}

function getDispositionValue(disposition, key) {
  const match = disposition.match(new RegExp(`${key}="([^"]*)"`, 'i'));
  return match?.[1] || '';
}

function normalizeApplication(fields, files) {
  const application = {
    name: required(fields.name, '请填写您的称呼。'),
    phone: required(fields.phone, '请填写联系电话。'),
    position: required(fields.position, '请选择意向岗位。'),
    city: fields.city || '未填写',
    experience: fields.experience || '未填写',
    resume: files.resume
  };

  if (!application.resume || !application.resume.content.length) {
    throw new PublicError('请上传简历附件。');
  }
  if (application.resume.content.length > MAX_FILE_BYTES) {
    throw new PublicError('简历附件建议控制在 4MB 内，请压缩后再投递。', 413);
  }

  return application;
}

function required(value, message) {
  const trimmed = String(value || '').trim();
  if (!trimmed) throw new PublicError(message);
  return trimmed;
}

function buildEmail(application) {
  const submittedAt = new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' });
  const subject = `可可牛招聘投递｜${application.position}｜${application.name}`;
  const rows = [
    ['意向岗位', application.position],
    ['姓名', application.name],
    ['联系电话', application.phone],
    ['所在城市', application.city],
    ['过往经验', application.experience],
    ['提交时间', submittedAt]
  ];
  const htmlRows = rows.map(([label, value]) => `
    <tr>
      <td style="width:110px;padding:10px 12px;border-bottom:1px solid #eadfce;color:#7c5641;">${escapeHtml(label)}</td>
      <td style="padding:10px 12px;border-bottom:1px solid #eadfce;color:#241b19;">${escapeHtml(value).replace(/\n/g, '<br>')}</td>
    </tr>
  `).join('');

  return {
    subject,
    html: `
      <div style="font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',Arial,sans-serif;background:#f5f0e5;padding:28px;color:#241b19;">
        <div style="max-width:680px;margin:0 auto;background:#fffaf0;border:1px solid #eadfce;padding:28px;">
          <p style="margin:0 0 10px;color:#58070d;letter-spacing:.14em;font-size:12px;">KOKO BOWL CAREER APPLICATION</p>
          <h1 style="margin:0 0 22px;font-size:26px;font-weight:500;color:#58070d;">新的简历投递</h1>
          <table style="width:100%;border-collapse:collapse;font-size:14px;line-height:1.7;">${htmlRows}</table>
          <p style="margin:22px 0 0;color:#7c5641;font-size:12px;">简历附件已随邮件发送。</p>
        </div>
      </div>
    `,
    text: rows.map(([label, value]) => `${label}：${value}`).join('\n'),
    attachment: application.resume
  };
}

async function sendWithResend(email) {
  const from = process.env.APPLICATION_FROM_EMAIL || 'KOKO BOWL Careers <onboarding@resend.dev>';
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from,
      to: [TO_EMAIL],
      subject: email.subject,
      html: email.html,
      text: email.text,
      attachments: [{
        filename: email.attachment.filename,
        content: email.attachment.content.toString('base64')
      }]
    })
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Resend failed: ${detail}`);
  }
}

async function sendWithSmtp(email) {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 465);
  const secure = String(process.env.SMTP_SECURE || (port === 465)).toLowerCase() !== 'false';
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.APPLICATION_FROM_EMAIL || user;
  const fromEmail = extractEmail(from);
  const socket = secure
    ? tls.connect({ host, port, servername: host })
    : net.connect({ host, port });

  socket.setTimeout(12000);

  try {
    await expectSmtp(socket, [220]);
    await smtpCommand(socket, `EHLO ${process.env.VERCEL_URL || 'koko-bowl.local'}`, [250]);
    await smtpCommand(socket, 'AUTH LOGIN', [334]);
    await smtpCommand(socket, Buffer.from(user).toString('base64'), [334]);
    await smtpCommand(socket, Buffer.from(pass).toString('base64'), [235]);
    await smtpCommand(socket, `MAIL FROM:<${fromEmail}>`, [250]);
    await smtpCommand(socket, `RCPT TO:<${TO_EMAIL}>`, [250, 251]);
    await smtpCommand(socket, 'DATA', [354]);
    await smtpData(socket, buildMimeMessage({ ...email, from, fromEmail }));
    await smtpCommand(socket, 'QUIT', [221]);
  } finally {
    socket.end();
  }
}

function buildMimeMessage(email) {
  const boundary = `koko-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const attachment = email.attachment;
  const encodedFilename = encodeURIComponent(attachment.filename);

  return [
    `From: ${formatFrom(email.from, email.fromEmail)}`,
    `To: ${TO_EMAIL}`,
    `Subject: ${encodeHeader(email.subject)}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/mixed; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/html; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    wrapBase64(Buffer.from(email.html, 'utf8').toString('base64')),
    '',
    `--${boundary}`,
    `Content-Type: ${attachment.contentType}; name*=UTF-8''${encodedFilename}`,
    'Content-Transfer-Encoding: base64',
    `Content-Disposition: attachment; filename*=UTF-8''${encodedFilename}`,
    '',
    wrapBase64(attachment.content.toString('base64')),
    '',
    `--${boundary}--`
  ].join('\r\n');
}

function smtpCommand(socket, line, acceptedCodes) {
  const response = expectSmtp(socket, acceptedCodes);
  socket.write(`${line}\r\n`);
  return response;
}

function smtpData(socket, message) {
  const response = expectSmtp(socket, [250]);
  const dotStuffed = message.replace(/^\./gm, '..');
  socket.write(`${dotStuffed}\r\n.\r\n`);
  return response;
}

function expectSmtp(socket, acceptedCodes) {
  return new Promise((resolve, reject) => {
    let response = '';
    const cleanup = () => {
      socket.off('data', onData);
      socket.off('error', onError);
      socket.off('timeout', onTimeout);
    };
    const onError = error => {
      cleanup();
      reject(error);
    };
    const onTimeout = () => {
      cleanup();
      socket.destroy();
      reject(new Error('SMTP timeout'));
    };
    const onData = chunk => {
      response += chunk.toString('utf8');
      const lines = response.split(/\r?\n/).filter(Boolean);
      const last = lines[lines.length - 1] || '';
      const match = last.match(/^(\d{3})\s/);
      if (!match) return;

      cleanup();
      const code = Number(match[1]);
      if (!acceptedCodes.includes(code)) {
        reject(new Error(`SMTP ${code}: ${response}`));
        return;
      }
      resolve(response);
    };

    socket.on('data', onData);
    socket.on('error', onError);
    socket.on('timeout', onTimeout);
  });
}

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function sanitizeFilename(filename) {
  return String(filename || 'resume')
    .replace(/[\\/:*?"<>|\r\n]/g, '_')
    .slice(0, 120);
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function encodeHeader(value) {
  return `=?UTF-8?B?${Buffer.from(value, 'utf8').toString('base64')}?=`;
}

function wrapBase64(value) {
  return value.match(/.{1,76}/g)?.join('\r\n') || '';
}

function extractEmail(value) {
  const match = String(value).match(/<([^>]+)>/);
  return match?.[1] || String(value).trim();
}

function formatFrom(value, email) {
  if (String(value).includes('<')) return value;
  return `${encodeHeader('KOKO BOWL 招聘')} <${email}>`;
}
