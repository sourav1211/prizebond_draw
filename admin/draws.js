// =======================================================
// Admin Draws — Vue.js 2
// =======================================================

pageReady(function () {
  var adminDraws = new Vue({
    el: '#pageApp',
    data: function () {
      return {
        labels: LABELS.admin.draws,
        draws: [],
        form: { isEdit: false, id: '', drawNumber: '', drawMonth: '', drawYear: '', drawPublishDate: '', drawExpireDate: '', drawIsValid: 1, _origIsValid: 1 },
        busy: false,
        bengaliMonths: bengaliMonths,
        bengaliYears: bengaliYears,
        tableState: { page: 1, search: '', perPage: 10 },
        drawIsValidWarning: ''
      };
    },
    mounted: function () {
      var pre = document.getElementById('pre-app-loading');
      if (pre) pre.style.display = 'none';
      this.loadDraws();
    },
    watch: {
      'form.drawIsValid': function (val) {
        this.drawIsValidWarning = '';
        if (!this.form.isEdit) return;
        if (val === 1 && this.form._origIsValid === 0 && this._isExpired()) {
          this.drawIsValidWarning = 'মেয়াদোত্তীর্ণ ড্র সক্রিয় করা যাবে না';
          this.form.drawIsValid = 0;
        }
      }
    },
    methods: {
      _isExpired: function () {
        var exp = this.form.drawExpireDate;
        if (!exp) return false;
        var parts = exp.split('-');
        var expDate = new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0]));
        return expDate < new Date();
      },
      _isFuturePublish: function () {
        var pub = this.form.drawPublishDate;
        if (!pub) return false;
        var parts = pub.split('-');
        var pubDate = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        var today = new Date();
        today.setHours(0, 0, 0, 0);
        return pubDate > today;
      },
      loadDraws: function () {
        var self = this;
        withLoading(db.collection(CURL.drawMonthYear).get(), 'ড্র লোড হচ্ছে...')
          .then(function (snapshot) {
            self.draws = [];
            var promises = [];
            snapshot.forEach(function (doc) {
              var d = doc.data();
              d.id = doc.id;
              d.drawNumberCount = 0;
              self.draws.push(d);
              promises.push(
                db.collection(CURL.drawNumbers).where('drawMonthYearId', '==', doc.id).get()
                  .then(function (ns) { d.drawNumberCount = ns.size; })
              );
            });
            return Promise.all(promises);
          })
          .then(function () {
            self.draws.sort(function (a, b) {
              var pa = (a.drawPublishDate || '').split('-');
              var pb = (b.drawPublishDate || '').split('-');
              var dateA = new Date(pa[2], pa[1] - 1, pa[0]);
              var dateB = new Date(pb[2], pb[1] - 1, pb[0]);
              return dateB - dateA;
            });
          })
          .catch(function (err) { alert('Error: ' + err.message); });
      },
      showAddModal: function () {
        this.form = { isEdit: false, id: '', drawNumber: '', drawMonth: '', drawYear: '', drawPublishDate: '', drawExpireDate: '', drawIsValid: 1, _origIsValid: 1 };
        this.drawIsValidWarning = '';
        var el = document.getElementById('drawModal');
        var modal = new bootstrap.Modal(el);
        modal.show();
      },
      editDraw: function (draw) {
        var isValid = draw.drawIsValid == 1 ? 1 : 0;
        this.form = {
          isEdit: true, id: draw.id,
          drawNumber: draw.drawNumber, drawMonth: draw.drawMonth, drawYear: draw.drawYear,
          drawPublishDate: getDateInput(draw.drawPublishDate), drawExpireDate: draw.drawExpireDate,
          drawIsValid: isValid, _origIsValid: isValid
        };
        this.drawIsValidWarning = '';
        var el = document.getElementById('drawModal');
        var modal = new bootstrap.Modal(el);
        modal.show();
      },
      saveDraw: function () {
        var self = this;
        if (!self.form.drawNumber || !self.form.drawMonth || !self.form.drawYear || !self.form.drawPublishDate) {
          alert('সব ফিল্ড পূরণ করুন'); return;
        }
        // ড্র নাম্বার auto-convert: "123" → "১২৩তম", আর "১২৩তম" দিলে যেমন আছে তেমনই থাকবে
        self.form.drawNumber = normalizeDrawNumber(self.form.drawNumber);
        if (!self.form.drawNumber) { alert('সব ফিল্ড পূরণ করুন'); return; }
        self.busy = true;

        // Check max 8 active draws before creating new
        if (!self.form.isEdit) {
          db.collection(CURL.drawMonthYear).where('drawIsValid', '==', 1).get()
            .then(function (snap) {
              if (snap.size >= 8) {
                self.busy = false;
                Swal.fire({ icon: 'warning', title: 'সর্বোচ্চ ৮টি সক্রিয় ড্র থাকতে পারবে', text: 'নতুন ড্র তৈরি করতে প্রথমে কোনো একটি ড্র নিষ্ক্রিয় করুন।', confirmButtonText: 'OK' });
                return;
              }
              self._doSaveDraw();
            })
            .catch(function (err) { self.busy = false; alert('Error: ' + err.message); });
        } else {
          self._doSaveDraw();
        }
      },
      _doSaveDraw: function () {
        var self = this;
        var publishDate = fromDateInput(self.form.drawPublishDate);
        var expireDate = addYears(publishDate, 2);

        // Prevent if publish date is in the future
        if (self._isFuturePublish()) {
          self.busy = false;
          Swal.fire({ icon: 'warning', title: 'প্রকাশের তারিখ ভবিষ্যতের', text: 'প্রকাশের তারিখ আজের তারিখের পরে হতে পারে না।', confirmButtonText: 'OK' });
          return;
        }

        // Check if expire date is in the past (only for create)
        var expireParts = expireDate.split('-');
        var expireDateObj = new Date(Number(expireParts[2]), Number(expireParts[1]) - 1, Number(expireParts[0]));
        var isExpired = expireDateObj < new Date();

        if (!self.form.isEdit && isExpired) {
          self.busy = false;
          Swal.fire({ icon: 'warning', title: 'মেয়াদোত্তীর্ণ ড্র তৈরি করা যাবে না', text: 'এই ড্র-এর মেয়াদোত্তীর্ণ তারিখ ' + expireDate + ' যা আজের তারিখের আগে। বৈধ প্রকাশের তারিখ দিন।', confirmButtonText: 'OK' });
          return;
        }

        var data = {
          drawNumber: self.form.drawNumber, drawMonth: self.form.drawMonth, drawYear: self.form.drawYear,
          drawPublishDate: publishDate, drawExpireDate: expireDate, drawIsValid: self.form.isEdit ? self.form.drawIsValid : 1,
          drawInsertDate: getToday(), drawInsertBy: getSession().id,
          drawUpdateDate: getToday(), drawUpdateBy: getSession().id
        };

        if (self.form.isEdit) {
          withLoading(db.collection(CURL.drawMonthYear).doc(self.form.id).update(data))
            .then(function () {
              self.busy = false; closeModal('drawModal'); self.loadDraws();
              Swal.fire({ icon: 'success', title: self.labels.updated, confirmButtonText: 'OK' });
            })
            .catch(function (err) { self.busy = false; alert('Error: ' + err.message); });
        } else {
          db.collection(CURL.drawMonthYear)
            .where('drawMonth', '==', self.form.drawMonth)
            .where('drawYear', '==', self.form.drawYear)
            .get()
            .then(function (snap) {
              if (!snap.empty) { self.busy = false; alert(self.labels.exists); return; }
              var enYear = self.form.drawYear.replace(/[০-৯]/g, function (c) { return '০১২৩৪৫৬৭৮৯'.indexOf(c); });
              var enDrawNum = self.form.drawNumber.replace(/[০-৯]/g, function (c) { return '০১২৩৪৫৬৭৮৯'.indexOf(c); }).replace('তম', 'th');
              var customId = enYear + '-' + enDrawNum + '-' + Date.now();
              return db.collection(CURL.drawMonthYear).doc(customId).set(data);
            })
            .then(function () {
              self.busy = false; closeModal('drawModal'); self.loadDraws();
              Swal.fire({ icon: 'success', title: self.labels.saved, confirmButtonText: 'OK' });
            })
            .catch(function (err) { self.busy = false; if (err) alert('Error: ' + err.message); });
        }
      },
      deleteDraw: function (draw) {
        if (!confirm('"' + draw.drawNumber + '" ' + this.labels.confirmDelete)) return;
        var self = this;
        db.collection(CURL.drawMonthYear).doc(draw.id).delete()
          .then(function () { return db.collection(CURL.drawNumbers).where('drawMonthYearId', '==', draw.id).get(); })
          .then(function (snap) {
            var batch = db.batch();
            snap.forEach(function (doc) { batch.delete(doc.ref); });
            return batch.commit();
          })
          .then(function () { self.loadDraws(); })
          .catch(function (err) { alert('Error: ' + err.message); });
      },
      addNumbers: function (draw) {
        window.location.href = 'draw-numbers.html?drawId=' + draw.id;
      }
    }
  });
});
