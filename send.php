<?php
/* ============================================================
   Hair Transplant Antalya — consultation form handler
   Receives the consultation form (multipart/form-data),
   validates input, accepts ONE photo/video (size-limited),
   stores it, e-mails the clinic and logs the lead.
   Returns JSON: {"ok":true} or {"ok":false,"error":"…"}
   ============================================================ */

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

/* -------------------- CONFIG -------------------- */
$TO_EMAIL    = 'treatmentinturkeyant@gmail.com';   // clinic inbox
$FROM_EMAIL  = 'no-reply@' . preg_replace('/[^a-z0-9.\-]/i', '', $_SERVER['HTTP_HOST'] ?? 'hairtransplantantalya.com');
$MAX_BYTES   = 25 * 1024 * 1024;                   // 25 MB hard limit
$UPLOAD_DIR  = __DIR__ . '/uploads';
$LOG_FILE    = __DIR__ . '/uploads/leads.csv';

// allowed MIME type => file extension
$ALLOWED = [
  'image/jpeg' => 'jpg', 'image/png'  => 'png', 'image/webp' => 'webp',
  'image/heic' => 'heic', 'image/heif' => 'heif',
  'video/mp4'  => 'mp4', 'video/quicktime' => 'mov',
  'video/webm' => 'webm', 'video/x-msvideo' => 'avi',
];

/* -------------------- HELPERS -------------------- */
function fail($msg, $code = 400) {
  http_response_code($code);
  echo json_encode(['ok' => false, 'error' => $msg], JSON_UNESCAPED_UNICODE);
  exit;
}
function ok() {
  echo json_encode(['ok' => true], JSON_UNESCAPED_UNICODE);
  exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
  fail('Method not allowed', 405);
}

// If the POST exceeded post_max_size, PHP empties $_POST/$_FILES.
if (empty($_POST) && empty($_FILES) &&
    (int)($_SERVER['CONTENT_LENGTH'] ?? 0) > 0) {
  fail('Файл слишком большой / File is too large (max 25 MB)', 413);
}

/* -------------------- HONEYPOT -------------------- */
// Hidden field bots tend to fill in; humans never see it.
if (!empty($_POST['company'])) { ok(); }   // silently accept & drop

/* -------------------- VALIDATE FIELDS -------------------- */
$name    = trim($_POST['name']    ?? '');
$phone   = trim($_POST['phone']   ?? '');
$service = trim($_POST['service'] ?? '');
$msg     = trim($_POST['msg']     ?? '');
$page    = trim($_POST['page']    ?? '');
$lang    = (($_POST['lang'] ?? 'ru') === 'en') ? 'en' : 'ru';

if ($name === '' || mb_strlen($name) > 120) {
  fail($lang === 'en' ? 'Enter your name' : 'Введите имя');
}
$digits = preg_replace('/\D+/', '', $phone);
if (strlen($digits) < 7 || strlen($digits) > 20) {
  fail($lang === 'en' ? 'Enter a valid phone number' : 'Введите корректный номер');
}
// strip header-injection attempts
$name  = str_replace(["\r", "\n"], ' ', $name);
$phone = str_replace(["\r", "\n"], ' ', $phone);

/* -------------------- HANDLE UPLOAD -------------------- */
$savedPath = null; $origName = null; $fileMime = null;

if (!empty($_FILES['attachment']) &&
    isset($_FILES['attachment']['error']) &&
    $_FILES['attachment']['error'] !== UPLOAD_ERR_NO_FILE) {

  $f = $_FILES['attachment'];

  switch ($f['error']) {
    case UPLOAD_ERR_OK: break;
    case UPLOAD_ERR_INI_SIZE:
    case UPLOAD_ERR_FORM_SIZE:
      fail($lang === 'en' ? 'File is too large (max 25 MB)' : 'Файл слишком большой (макс. 25 МБ)', 413);
    case UPLOAD_ERR_PARTIAL:
      fail($lang === 'en' ? 'Upload was interrupted, please retry' : 'Загрузка прервана, попробуйте снова');
    default:
      fail($lang === 'en' ? 'Could not upload the file' : 'Не удалось загрузить файл', 500);
  }

  if ($f['size'] <= 0 || $f['size'] > $MAX_BYTES) {
    fail($lang === 'en' ? 'File exceeds the 25 MB limit' : 'Файл превышает лимит 25 МБ', 413);
  }
  if (!is_uploaded_file($f['tmp_name'])) {
    fail('Invalid upload', 400);
  }

  // verify the REAL mime type, not the client-supplied one
  $finfo = new finfo(FILEINFO_MIME_TYPE);
  $fileMime = $finfo->file($f['tmp_name']);
  if (!isset($ALLOWED[$fileMime])) {
    fail($lang === 'en'
      ? 'Unsupported format. Allowed: JPG, PNG, WEBP, HEIC, MP4, MOV, WEBM'
      : 'Неподдерживаемый формат. Разрешено: JPG, PNG, WEBP, HEIC, MP4, MOV, WEBM');
  }

  if (!is_dir($UPLOAD_DIR)) { @mkdir($UPLOAD_DIR, 0775, true); }
  if (!is_writable($UPLOAD_DIR)) {
    fail($lang === 'en' ? 'Server cannot store the file' : 'Сервер не может сохранить файл', 500);
  }

  $ext      = $ALLOWED[$fileMime];
  $safeName = date('Ymd_His') . '_' . bin2hex(random_bytes(6)) . '.' . $ext;
  $dest     = $UPLOAD_DIR . '/' . $safeName;

  if (!move_uploaded_file($f['tmp_name'], $dest)) {
    fail($lang === 'en' ? 'Could not save the file' : 'Не удалось сохранить файл', 500);
  }
  @chmod($dest, 0644);

  $savedPath = $dest;
  $origName  = preg_replace('/[\r\n]+/', ' ', $f['name']);
}

/* -------------------- COMPOSE E-MAIL -------------------- */
$subject = '=?UTF-8?B?' . base64_encode('Новая заявка — Hair Transplant Antalya') . '?=';

$lines = [
  'Новая заявка с сайта Hair Transplant Antalya',
  '----------------------------------------',
  'Имя:        ' . $name,
  'Телефон:    ' . $phone,
  'Процедура:  ' . ($service !== '' ? $service : '—'),
  'Сообщение:  ' . ($msg !== '' ? $msg : '—'),
  'Страница:   ' . ($page !== '' ? $page : '—'),
  'Язык сайта: ' . strtoupper($lang),
  'IP:         ' . ($_SERVER['REMOTE_ADDR'] ?? '—'),
  'Дата:       ' . date('Y-m-d H:i:s'),
];
if ($savedPath) {
  $lines[] = 'Вложение:   ' . $origName . ' (' . round(filesize($savedPath) / 1048576, 2) . ' MB)';
}
$body = implode("\r\n", $lines);

$boundary = 'b_' . bin2hex(random_bytes(10));
$headers  = [];
$headers[] = 'From: Hair Transplant Antalya <' . $FROM_EMAIL . '>';
$headers[] = 'Reply-To: ' . $name . ' <' . $FROM_EMAIL . '>';
$headers[] = 'MIME-Version: 1.0';

if ($savedPath) {
  $headers[] = 'Content-Type: multipart/mixed; boundary="' . $boundary . '"';

  $eml  = '--' . $boundary . "\r\n";
  $eml .= "Content-Type: text/plain; charset=UTF-8\r\n";
  $eml .= "Content-Transfer-Encoding: 8bit\r\n\r\n";
  $eml .= $body . "\r\n\r\n";

  $eml .= '--' . $boundary . "\r\n";
  $eml .= 'Content-Type: ' . $fileMime . '; name="' . $origName . "\"\r\n";
  $eml .= "Content-Transfer-Encoding: base64\r\n";
  $eml .= 'Content-Disposition: attachment; filename="' . $origName . "\"\r\n\r\n";
  $eml .= chunk_split(base64_encode(file_get_contents($savedPath))) . "\r\n";
  $eml .= '--' . $boundary . "--";

  $mailBody = $eml;
} else {
  $headers[] = 'Content-Type: text/plain; charset=UTF-8';
  $mailBody  = $body;
}

// mail() may be disabled locally; don't fail the lead if it is.
$mailSent = @mail($TO_EMAIL, $subject, $mailBody, implode("\r\n", $headers));

/* -------------------- LOG (backup) -------------------- */
@file_put_contents(
  $LOG_FILE,
  implode(',', array_map(function ($v) {
    return '"' . str_replace('"', '""', (string)$v) . '"';
  }, [
    date('Y-m-d H:i:s'), $name, $phone, $service, $msg, $page, $lang,
    $origName ?? '', $mailSent ? 'mailed' : 'no-mail',
  ])) . "\n",
  FILE_APPEND | LOCK_EX
);

/* -------------------- DONE -------------------- */
ok();
