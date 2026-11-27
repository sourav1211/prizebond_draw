function toBengaliNum(num) {
  var bengali = { '0':'০','1':'১','2':'২','3':'৩','4':'৪','5':'৫','6':'৬','7':'৭','8':'৮','9':'৯' };
  return String(num).split('').map(function (c) { return bengali[c] || c; }).join('');
}

function fromBengaliNum(str) {
  var english = { '০':'0','১':'1','২':'2','৩':'3','৪':'4','৫':'5','৬':'6','৭':'7','৮':'8','৯':'9' };
  return String(str).split('').map(function (c) { return english[c] || c; }).join('');
}

// ড্র নাম্বার normalize করে:
//   "123"      → "১২৩তম"   (ইংরেজি সংখ্যা → বাংলা সংখ্যা + "তম" যোগ হবে)
//   "১২৩তম"    → "১২৩তম"   (যা আছে ঠিক তাই থাকবে, কোনো পরিবর্তন নয়)
function normalizeDrawNumber(input) {
  var s = String(input == null ? '' : input).trim();
  if (!s) return '';
  s = s.replace(/[0-9]/g, function (c) { return toBengaliNum(c); });
  if (s.indexOf('তম') === -1) s = s + 'তম';
  return s;
}

function formatNumber(num) {
  return Number(num).toLocaleString('en-IN');
}

function getToday() {
  var d = new Date();
  return pad(d.getDate()) + '-' + pad(d.getMonth() + 1) + '-' + d.getFullYear();
}

function getDateInput(dateStr) {
  if (!dateStr) return '';
  var parts = dateStr.split('-');
  if (parts.length === 3) return parts[2] + '-' + parts[1] + '-' + parts[0];
  return '';
}

function fromDateInput(input) {
  if (!input) return '';
  var parts = input.split('-');
  if (parts.length === 3) return pad(parseInt(parts[2])) + '-' + pad(parseInt(parts[1])) + '-' + parts[0];
  return '';
}

function addYears(dateStr, years) {
  if (!dateStr) return '';
  var parts = dateStr.split('-');
  var d = new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0]));
  d.setFullYear(d.getFullYear() + years);
  return pad(d.getDate()) + '-' + pad(d.getMonth() + 1) + '-' + d.getFullYear();
}

function pad(n) { return n < 10 ? '0' + n : '' + n; }

function padNum(n, len) {
  var s = '' + n;
  while (s.length < len) s = '0' + s;
  return s;
}

function filterData(data, search, keys) {
  if (!search) return data;
  var q = search.toLowerCase();
  return data.filter(function (item) {
    return keys.some(function (k) {
      var val = item[k];
      return val !== undefined && val !== null && String(val).toLowerCase().indexOf(q) >= 0;
    });
  });
}

function paginate(data, page, perPage) {
  var start = (page - 1) * perPage;
  return data.slice(start, start + perPage);
}

function getPg(data, state, keys) {
  var filtered = filterData(data, state.search, keys);
  var perPage = Number(state.perPage) || filtered.length;
  var totalPages = Math.ceil(filtered.length / perPage) || 1;
  if (state.page > totalPages) state.page = totalPages;
  var start = (state.page - 1) * perPage;
  return {
    items: filtered.slice(start, start + perPage),
    totalItems: filtered.length,
    totalPages: totalPages,
    startIndex: start + 1,
    filtered: filtered
  };
}

function exportToExcel(tableId, filename) {
  var table = document.getElementById(tableId);
  if (!table) return;
  var ws = XLSX.utils.table_to_sheet(table, { raw: true });
  var range = XLSX.utils.decode_range(ws['!ref']);
  var cols = [];
  for (var C = range.s.c; C <= range.e.c; C++) {
    var maxW = 10;
    for (var R = range.s.r; R <= range.e.r; R++) {
      var addr = XLSX.utils.encode_cell({ r: R, c: C });
      var cell = ws[addr];
      if (cell && cell.v !== undefined && cell.v !== null) {
        var len = String(cell.v).length;
        if (len > maxW) maxW = len;
      }
    }
    cols.push({ wch: Math.min(maxW + 3, 60) });
  }
  ws['!cols'] = cols;
  var wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
  XLSX.writeFile(wb, (filename || 'export') + '.xlsx');
}

function closeModal(id) {
  var el = document.getElementById(id);
  var modal = bootstrap.Modal.getInstance(el);
  if (modal) modal.hide();
}

function findBy(id, arr) {
  for (var i = 0; i < arr.length; i++) {
    if (arr[i].id === id) return arr[i];
  }
  return null;
}

function getQueryParam(name) {
  var params = new URLSearchParams(window.location.search);
  return params.get(name) || '';
}
