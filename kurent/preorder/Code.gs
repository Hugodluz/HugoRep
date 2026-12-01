/**
 * KURENT — Pré-encomendas → Google Sheets
 * Recebe os pedidos do site (POST JSON) e guarda-os na folha "Pedidos",
 * uma linha por peça. Responde {ok:true,id} só depois de gravar.
 * Instalação: ver README.md nesta pasta.
 */
const SHEET_NAME = 'Pedidos';
const HEADERS = ['recebido_em', 'pedido', 'criado_em', 'estado', 'nome', 'telefone', 'email', 'zona', 'entrega',
  'notas', 'peca_id', 'peca', 'cor', 'tamanho', 'quantidade', 'preco_unit', 'total_pedido', 'sinal', 'moeda', 'origem'];
const MAX_ITEMS = 20;

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    const order = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const err = validate_(order);
    if (err) return json_({ ok: false, error: err });

    const sheet = sheet_();
    // Pedido já gravado (o cliente carregou duas vezes): confirma sem duplicar.
    const ids = sheet.getLastRow() > 1 ? sheet.getRange(2, 2, sheet.getLastRow() - 1, 1).getValues().flat() : [];
    if (ids.indexOf(order.id) !== -1) return json_({ ok: true, id: order.id, duplicate: true });

    const c = order.customer;
    const now = new Date();
    const rows = order.items.map(function (i) {
      return [now, order.id, order.createdAt, 'pendente', safe_(c.name), "'" + String(c.phone), safe_(c.email), safe_(c.zone),
        safe_(c.delivery), safe_(c.notes), safe_(i.productId), safe_(i.name), safe_(i.color), safe_(i.size),
        Number(i.qty), Number(i.unitPrice), Number(order.total), Number(order.deposit), safe_(order.currency), safe_(order.source)];
    });
    sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, HEADERS.length).setValues(rows);
    SpreadsheetApp.flush();
    return json_({ ok: true, id: order.id });
  } catch (x) {
    return json_({ ok: false, error: 'server_error' });
  } finally {
    try { lock.releaseLock(); } catch (y) {}
  }
}

function doGet() { return json_({ ok: true, service: 'kurent-preorders' }); }

function validate_(o) {
  if (!o || typeof o !== 'object') return 'bad_body';
  if (!/^PE-[A-Z0-9]{6,12}$/.test(String(o.id || ''))) return 'bad_id';
  const c = o.customer || {};
  if (!c.name || String(c.name).length > 80) return 'bad_name';
  if (!/^\d{9,15}$/.test(String(c.phone || ''))) return 'bad_phone';
  if (!c.zone || String(c.zone).length > 80) return 'bad_zone';
  if (!Array.isArray(o.items) || !o.items.length || o.items.length > MAX_ITEMS) return 'bad_items';
  for (var k = 0; k < o.items.length; k++) {
    var q = Number(o.items[k].qty);
    if (!(q >= 1 && q <= 10)) return 'bad_qty';
  }
  return '';
}

// Evita que um texto comece por = + - @ (fórmulas no Sheets).
function safe_(v) { var s = String(v == null ? '' : v).slice(0, 300); return /^[=+\-@]/.test(s) ? "'" + s : s; }

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) sh = ss.insertSheet(SHEET_NAME);
  if (sh.getLastRow() === 0) { sh.appendRow(HEADERS); sh.setFrozenRows(1); }
  return sh;
}

function json_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }
