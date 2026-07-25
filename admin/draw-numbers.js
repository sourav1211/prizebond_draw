// =======================================================
// Admin Draw Numbers (Add) — Vue.js 2
// =======================================================

pageReady(function () {
  var drawNumbers = new Vue({
    el: '#pageApp',
    data: function () {
      return {
        labels: LABELS.admin.addNumbers,
        selectedDraw: {},
        tab: 'pdf',
        preview: [],
        pdfFile: null,
        parsing: false,
        confirmBusy: false,
        manualNumber: '',
        manualPrize: '',
        manualAmount: '',
        quickPrize: '',
        quickAmount: ''
      };
    },
    mounted: function () {
      var self = this;
      var pre = document.getElementById('pre-app-loading');
      if (pre) pre.style.display = 'none';
      var drawId = getQueryParam('drawId');
      if (drawId) {
        withLoading(db.collection(CURL.drawMonthYear).doc(drawId).get(), 'লোড হচ্ছে...')
          .then(function (doc) {
            if (doc.exists) {
              var d = doc.data();
              d.id = doc.id;
              self.selectedDraw = d;
            }
          })
          .catch(function (err) { alert('Error: ' + err.message); });
      }
    },
    methods: {
      handleFile: function (e) {
        if (e.target.files.length) this.pdfFile = e.target.files[0];
      },
      handleDrop: function (e) {
        if (e.dataTransfer.files.length) this.pdfFile = e.dataTransfer.files[0];
      },
      parsePdf: function () {
        var self = this;
        if (!self.pdfFile) return;
        self.parsing = true;
        showSpinner('PDF পড়া হচ্ছে...');

        var reader = new FileReader();
        reader.onload = function (e) {
          var typedarray = new Uint8Array(e.target.result);
          pdfjsLib.getDocument(typedarray).promise
            .then(function (pdfDoc) {
              var allText = '';
              var pagePromises = [];
              for (var i = 1; i <= pdfDoc.numPages; i++) {
                pagePromises.push(pdfDoc.getPage(i).then(function (page) {
                  return page.getTextContent().then(function (textContent) {
                    textContent.items.forEach(function (item) { allText += item.str + ' '; });
                  });
                }));
              }
              hideSpinner();
              return Promise.all(pagePromises).then(function () { return allText; });
            })
            .then(function (text) {
              showSpinner('নম্বর এক্সট্রাক্ট করা হচ্ছে...');
              var englishText = fromBengaliNum(text);
              var prefixPattern = /[\u0980-\u09FF]+/g;
              var digitPattern = /\b(\d{6,7})\b/g;
              var numbers = [];
              var m;
              while ((m = digitPattern.exec(englishText)) !== null) { numbers.push(m[1]); }
              var prefixes = [];
              var pm;
              while ((pm = prefixPattern.exec(text)) !== null) { prefixes.push(pm[0].trim()); }
              var results = [];
              for (var j = 0; j < numbers.length; j++) {
                results.push({ drawSerialNumber: numbers[j], drawSerialNumberSeries: prefixes[j] || '', drawPrizeTier: '', drawAmount: 0, drawMonthYearId: self.selectedDraw.id });
              }
              var seen = {};
              self.preview = results.filter(function (r) {
                var key = r.drawSerialNumber;
                if (seen[key]) return false;
                seen[key] = true;
                return true;
              });
              self.parsing = false;
              hideSpinner();
              if (self.preview.length === 0) alert('PDF থেকে কোন নম্বর পাওয়া যায়নি।');
            })
            .catch(function (err) {
              self.parsing = false;
              hideSpinner();
              alert('PDF পড়তে ব্যর্থ: ' + err.message);
            });
        };
        reader.readAsArrayBuffer(self.pdfFile);
      },
      addManual: function () {
        var self = this;
        var num = self.manualNumber.trim();
        if (!num) { alert(LABELS.admin.addNumbers.fillSerial); return; }
        var dup = self.preview.some(function (p) { return p.drawSerialNumber === num; });
        if (!dup) {
          self.preview.push({
            drawSerialNumber: num, drawSerialNumberSeries: '', drawPrizeTier: self.manualPrize,
            drawAmount: Number(self.manualAmount) || 0, drawMonthYearId: self.selectedDraw.id
          });
        } else {
          alert(LABELS.admin.addNumbers.duplicate);
        }
        self.manualNumber = '';
      },
      copyToRow: function (n) {
        var self = this;
        n.drawPrizeTier = self.quickPrize;
        n.drawAmount = Number(self.quickAmount) || 0;
      },
      confirmNumbers: function () {
        var self = this;
        if (self.preview.length === 0) { alert(LABELS.admin.addNumbers.noNumbersSave); return; }
        self.confirmBusy = true;
        showSpinner('সংরক্ষণ করা হচ্ছে...');

        var batch = db.batch();
        var enDrawNum = (self.selectedDraw.drawNumber || '').replace(/[০-৯]/g, function (c) { return '০১২৩৪৫৬৭৮৯'.indexOf(c); }).replace('তম', 'th');
        self.preview.forEach(function (n) {
          var customId = n.drawSerialNumber + '-' + enDrawNum + '-' + Date.now();
          var ref = db.collection(CURL.drawNumbers).doc(customId);
          batch.set(ref, {
            drawMonthYearId: self.selectedDraw.id, drawSerialNumber: n.drawSerialNumber,
            drawSerialNumberSeries: n.drawSerialNumberSeries, drawPrizeTier: n.drawPrizeTier,
            drawAmount: Number(n.drawAmount) || 0, drawInsertDate: getToday(), drawUpdateDate: getToday(),
            drawInsertBy: getSession().id, drawUpdateBy: getSession().id
          });
        });

        batch.commit()
          .then(function () {
            self.confirmBusy = false;
            hideSpinner();
            var count = self.preview.length;
            self.preview = [];
            Swal.fire({ icon: 'success', title: count + ' ' + LABELS.admin.addNumbers.confirmSuccess, confirmButtonText: 'OK' });
          })
          .catch(function (err) {
            self.confirmBusy = false;
            hideSpinner();
            alert('Error: ' + err.message);
          });
      }
    }
  });
});
